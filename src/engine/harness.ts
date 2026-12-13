/** Python side of the runtime: runs player code with fake input(), captures stdout, globals and errors. Shared by the worker and scripts/verify-missions.mjs. */
export const HARNESS = String.raw`
import sys, io, json, builtins, traceback, linecache

class _OutputLimit(Exception):
    pass

class _Capture(io.StringIO):
    LIMIT = 200_000
    def write(self, s):
        if self.tell() + len(s) > self.LIMIT:
            super().write(s[: max(0, self.LIMIT - self.tell())])
            raise _OutputLimit("saída excedeu 200.000 caracteres")
        return super().write(s)

def _describe(v, depth=0):
    t = type(v).__name__
    try:
        r = repr(v)
    except Exception:
        r = "<?>"
    if len(r) > 2000:
        r = r[:2000] + "…"
    val = None
    if isinstance(v, (bool, int, float, str)) or v is None:
        if isinstance(v, float) and (v != v or v in (float("inf"), float("-inf"))):
            val = None
        else:
            val = v
    elif isinstance(v, (list, tuple, dict)):
        try:
            val = json.loads(json.dumps(v))
        except Exception:
            val = None
    return {"type": t, "value": val, "repr": r}

def __mark1_run(code, inputs_json, preset_json, probes_json="{}"):
    inputs = list(json.loads(inputs_json))
    preset = json.loads(preset_json)
    out = _Capture()
    state = {"calls": 0}
    def fake_input(prompt=""):
        state["calls"] += 1
        out.write(str(prompt))
        if not inputs:
            raise EOFError("EOF when reading a line")
        value = str(inputs.pop(0))
        out.write(value + "\n")
        return value
    b = dict(builtins.__dict__)
    b["input"] = fake_input
    ns = {"__name__": "__main__", "__builtins__": b}
    ns.update(preset)
    linecache.cache["<mark1>"] = (len(code), None, code.splitlines(True), "<mark1>")
    error = None
    old_out, old_err = sys.stdout, sys.stderr
    sys.stdout = out
    sys.stderr = out
    try:
        exec(compile(code, "<mark1>", "exec"), ns)
    except BaseException as e:
        line = None
        src = None
        if isinstance(e, SyntaxError) and e.filename == "<mark1>":
            line = e.lineno
            src = (e.text or "").rstrip("\n") or None
            tb_text = "".join(traceback.format_exception_only(type(e), e))
        else:
            frames = [f for f in traceback.extract_tb(e.__traceback__) if f.filename == "<mark1>"]
            if frames:
                line = frames[-1].lineno
                src = frames[-1].line
            body = "".join(traceback.format_list(frames))
            tb_text = "Traceback (most recent call last):\n" + body + "".join(traceback.format_exception_only(type(e), e))
        msg = str(e) if not isinstance(e, SyntaxError) else (e.msg or str(e))
        if isinstance(e, _OutputLimit):
            name = "OutputLimitError"
        else:
            name = type(e).__name__
        error = {"type": name, "message": msg, "line": line, "source": src, "traceback": tb_text}
    finally:
        sys.stdout, sys.stderr = old_out, old_err
    probes = {}
    if error is None:
        # Evaluate test probes (function calls) in the program's namespace.
        for name, expr in json.loads(probes_json).items():
            pout = _Capture()
            sys.stdout = pout
            try:
                probes[name] = _describe(eval(compile(expr, "<probe>", "eval"), ns))
            except BaseException as e:
                probes[name] = {"type": "exception", "value": None, "repr": type(e).__name__ + ": " + str(e), "exc": type(e).__name__}
            finally:
                sys.stdout = old_out
            probes[name]["stdout"] = pout.getvalue()
    vars_ = {}
    for k, v in list(ns.items()):
        if k.startswith("_") or k == "__builtins__":
            continue
        if callable(v) and not isinstance(v, type):
            vars_[k] = {"type": "function", "value": None, "repr": "<function " + k + ">"}
            continue
        if type(v).__name__ == "module":
            continue
        vars_[k] = _describe(v)
    return json.dumps({
        "ok": error is None,
        "stdout": out.getvalue(),
        "vars": vars_,
        "error": error,
        "unusedInputs": len(inputs),
        "inputCalls": state["calls"],
        "probes": probes,
    })
`
