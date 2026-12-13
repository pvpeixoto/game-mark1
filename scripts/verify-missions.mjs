// Runs reference solutions (including alternative and broken ones) against every
// mission's behavioural tests, using the same Python harness as the game.
// Usage: npm run verify
import { createServer } from 'vite'
import { loadPyodide } from 'pyodide'

const vite = await createServer({ server: { middlewareMode: true }, appType: 'custom', logLevel: 'error' })
const { MISSIONS } = await vite.ssrLoadModule('/src/data/chapters.ts')
const { HARNESS } = await vite.ssrLoadModule('/src/engine/harness.ts')
const { diagnose } = await vite.ssrLoadModule('/src/engine/errors.ts')
const py = await loadPyodide()
py.runPython(HARNESS)
const runPy = py.globals.get('__mark1_run')
const run = (code, inputs = [], preset = {}, probes = {}) => JSON.parse(runPy(code, JSON.stringify(inputs), JSON.stringify(preset), JSON.stringify(probes)))

/** [missionId, label, code, shouldPass] */
const CASES = [
  ['c1m1', 'canonical', 'component = "car battery"\nvoltage = 12\ncharge = 0.38\nfunctional = True\nprint(component, voltage)', true],
  ['c1m1', 'alt f-string', 'component, voltage, charge, functional = "Car Battery", 12, 0.38, True\nprint(f"{component}: {voltage} V")', true],
  ['c1m1', 'wrong: voltage float', 'component = "car battery"\nvoltage = 12.0\ncharge = 0.38\nfunctional = True\nprint(component, voltage)', false],
  ['c1m1', 'wrong: true lowercase', 'component = "car battery"\nvoltage = 12\ncharge = 0.38\nfunctional = true', false],
  ['c1m2', 'canonical', 'part = input("Peça: ")\norigin = input("Origem: ")\nprint(f"REGISTERED: {part} ({origin})")', true],
  ['c1m2', 'alt concat', 'p = input()\no = input()\nprint("REGISTERED: " + p + " (" + o + ")")', true],
  ['c1m2', 'wrong: missing parens', 'p = input()\no = input()\nprint("REGISTERED:", p, o)', false],
  ['c1m3', 'canonical', 'v = int(input())\nc = float(input())\nw = int(input())\nenergy = v * c\nminutes = int(energy * 60 / w)\nprint(f"ENERGY: {energy} Wh")\nprint(f"AUTONOMY: {minutes // 60}h {minutes % 60}min")', true],
  ['c1m3', 'alt divmod', 'v, c, w = int(input()), float(input()), int(input())\ne = v * c\nh, m = divmod(int(e * 60 / w), 60)\nprint("ENERGY:", round(e, 2), "Wh")\nprint("AUTONOMY:", str(h) + "h", str(m) + "min")', true],
  ['c1m3', 'wrong: no conversion', 'v = input()\nc = input()\nw = input()\nprint(v * c)', false],
  ['c1m4', 'canonical', 'n = int(input())\nw = float(input())\nloss = int(input())\nnet = n * w * (1 - loss / 100)\nprint(f"OUTPUT: {net:.1f} W")\nmonitor_online = True\nprint("MONITOR: ONLINE")', true],
  ['c1m4', 'wrong: 2 decimals', 'n = int(input())\nw = float(input())\nloss = int(input())\nnet = n * w * (1 - loss / 100)\nprint(f"OUTPUT: {net:.2f} W")\nmonitor_online = True\nprint("MONITOR: ONLINE")', false],
  ['c2m1', 'canonical', 'overheating = reactor_temperature >= critical_temperature\nif overheating:\n    print("CRITICAL")\nelse:\n    print("NORMAL")', true],
  ['c2m1', 'alt ternary', 'overheating = not (reactor_temperature < critical_temperature)\nprint("CRITICAL" if overheating else "NORMAL")', true],
  ['c2m1', 'wrong: > instead of >=', 'overheating = reactor_temperature > critical_temperature\nprint("CRITICAL" if overheating else "NORMAL")', false],
  ['c2m1', 'wrong: syntax', 'if reactor_temperature >= critical_temperature\n    print("CRITICAL")', false],
  ['c2m2', 'canonical', 'stable = 0.8 <= field_strength <= 1.2 and coolant_ok and vibration <= 7\nunstable = not stable\nprint("UNSTABLE" if unstable else "STABLE")', true],
  ['c2m2', 'alt or', 'unstable = field_strength < 0.8 or field_strength > 1.2 or not coolant_ok or vibration > 7\nif unstable:\n    print("Status: UNSTABLE")\nelse:\n    print("Status: STABLE")', true],
  ['c2m2', 'wrong: exclusive bounds', 'unstable = not (0.8 < field_strength < 1.2 and coolant_ok and vibration < 7)\nprint("UNSTABLE" if unstable else "STABLE")', false],
  ['c2m3', 'canonical', 'if energy_level >= 80:\n    energy_status = "OPTIMAL"\nelif energy_level >= 50:\n    energy_status = "NOMINAL"\nelif energy_level >= 20:\n    energy_status = "LOW"\nelif energy_level > 0:\n    energy_status = "CRITICAL"\nelse:\n    energy_status = "DEPLETED"\nprint(energy_status)', true],
  ['c2m3', 'wrong: order', 'if energy_level >= 20:\n    energy_status = "LOW"\nelif energy_level >= 50:\n    energy_status = "NOMINAL"\nelif energy_level >= 80:\n    energy_status = "OPTIMAL"\nelif energy_level > 0:\n    energy_status = "CRITICAL"\nelse:\n    energy_status = "DEPLETED"\nprint(energy_status)', false],
  ['c2m4', 'canonical', 'alert_count = 0\nif reactor_temperature >= critical_temperature:\n    print("ALERT: OVERHEAT")\n    alert_count += 1\nif energy_level < 20:\n    print("ALERT: LOW POWER")\n    alert_count += 1\nif guard_distance < 10 and not door_locked:\n    print("ALERT: INTRUSION")\n    alert_count += 1\nif alert_count == 0:\n    print("ALL SYSTEMS NOMINAL")', true],
  ['c2m4', 'wrong: elif chain', 'alert_count = 0\nif reactor_temperature >= critical_temperature:\n    print("ALERT: OVERHEAT")\n    alert_count += 1\nelif energy_level < 20:\n    print("ALERT: LOW POWER")\n    alert_count += 1\nelif guard_distance < 10 and not door_locked:\n    print("ALERT: INTRUSION")\n    alert_count += 1\nelse:\n    print("ALL SYSTEMS NOMINAL")', false],
  ['c3m1', 'canonical', 'cycles = 0\nwhile forge_temp < target_temp:\n    forge_temp += heat_per_cycle\n    cycles += 1\n    print(f"CYCLE {cycles}: {forge_temp}")\nprint(f"FORGE READY: {cycles} CYCLES")', true],
  ['c3m1', 'alt while True', 'cycles = 0\nt = forge_temp\nwhile True:\n    if t >= target_temp:\n        break\n    t = t + heat_per_cycle\n    cycles = cycles + 1\n    print("CYCLE " + str(cycles) + ":", t)\nprint("FORGE READY:", cycles, "CYCLES")', true],
  ['c3m1', 'wrong: <= condition', 'cycles = 0\nwhile forge_temp <= target_temp:\n    forge_temp += heat_per_cycle\n    cycles += 1\n    print(f"CYCLE {cycles}: {forge_temp}")\nprint(f"FORGE READY: {cycles} CYCLES")', false],
  ['c3m1', 'wrong: print before heating', 'cycles = 0\nwhile forge_temp < target_temp:\n    cycles += 1\n    print(f"CYCLE {cycles}: {forge_temp}")\n    forge_temp += heat_per_cycle\nprint(f"FORGE READY: {cycles} CYCLES")', false],
  ['c3m2', 'canonical', 'n = int(input())\nbase = float(input())\nplates = []\nfor i in range(n):\n    t = base + 0.5 * i\n    plates.append(t)\n    print(f"PLATE {i + 1:02d}: {t:.1f} mm")\nprint(f"TOTAL THICKNESS: {sum(plates):.1f} mm")', true],
  ['c3m2', 'alt comprehension', 'n, base = int(input()), float(input())\nplates = [base + 0.5 * i for i in range(n)]\nfor num, t in enumerate(plates, start=1):\n    print("PLATE", str(num).zfill(2) + ":", t, "mm")\nprint("TOTAL THICKNESS:", sum(plates), "mm")', true],
  ['c3m2', 'wrong: no zero pad', 'n = int(input())\nbase = float(input())\nplates = []\nfor i in range(n):\n    plates.append(base + 0.5 * i)\n    print(f"PLATE {i + 1}: {plates[-1]} mm")\nprint(f"TOTAL THICKNESS: {sum(plates)} mm")', false],
  ['c3m2', 'wrong: range(1, n)', 'n = int(input())\nbase = float(input())\nplates = []\nfor i in range(1, n):\n    plates.append(base + 0.5 * i)', false],
  ['c3m3', 'canonical', 'total = 0.0\nheaviest = ("", 0.0)\nfor name, kg in parts.items():\n    print(f"{name}: {kg:.1f} kg")\n    total += kg\n    if kg > heaviest[1]:\n        heaviest = (name, kg)\nprint(f"TOTAL: {total:.1f} kg")\nprint(f"HEAVIEST: {heaviest[0]} ({heaviest[1]:.1f} kg)")\nprint("STATUS: OVERWEIGHT" if total > max_weight else "STATUS: OK")', true],
  ['c3m3', 'alt max()', 'for k in parts:\n    print(k + ":", parts[k], "kg")\ntotal = float(sum(parts.values()))\nname = max(parts, key=parts.get)\nheaviest = (name, parts[name])\nprint("TOTAL:", round(total, 1), "kg")\nprint("HEAVIEST:", name, "(" + str(parts[name]) + " kg)")\nif total > max_weight:\n    print("STATUS: OVERWEIGHT")\nelse:\n    print("STATUS: OK")', true],
  ['c3m3', 'wrong: heaviest list', 'total = 0.0\nheaviest = ["", 0.0]\nfor name, kg in parts.items():\n    print(f"{name}: {kg:.1f} kg")\n    total += kg\n    if kg > heaviest[1]:\n        heaviest = [name, kg]\nprint(f"TOTAL: {total:.1f} kg")\nprint(f"HEAVIEST: {heaviest[0]} ({heaviest[1]:.1f} kg)")\nprint("STATUS: OVERWEIGHT" if total > max_weight else "STATUS: OK")', false],
  ['c3m3', 'wrong: >= limit', 'total = 0.0\nheaviest = ("", 0.0)\nfor name, kg in parts.items():\n    print(f"{name}: {kg:.1f} kg")\n    total += kg\n    if kg > heaviest[1]:\n        heaviest = (name, kg)\nprint(f"TOTAL: {total:.1f} kg")\nprint(f"HEAVIEST: {heaviest[0]} ({heaviest[1]:.1f} kg)")\nprint("STATUS: OVERWEIGHT" if total >= max_weight else "STATUS: OK")', false],
  ['c3m4', 'canonical', 'schedule = []\nfor piece in transmission.split(";"):\n    piece = piece.strip()\n    if not piece:\n        continue\n    _, sector, hhmm = piece.split(":")\n    entry = (sector.strip().upper(), hhmm[:2] + ":" + hhmm[2:])\n    schedule.append(entry)\n    print(entry[0], entry[1])\nprint(f"PATROLS: {len(schedule)}")', true],
  ['c3m4', 'alt comprehension', 'items = [p.strip().split(":") for p in transmission.split(";") if p.strip()]\nschedule = [(s.upper(), f"{t[:2]}:{t[2:]}") for _, s, t in items]\nfor s, t in schedule:\n    print(s, t)\nprint("PATROLS:", len(schedule))', true],
  ['c3m4', 'wrong: keeps empty piece', 'schedule = []\nfor piece in transmission.split(";"):\n    parts = piece.strip().split(":")\n    if len(parts) == 3:\n        schedule.append((parts[1].upper(), parts[2][:2] + ":" + parts[2][2:]))\n    else:\n        schedule.append(("", ""))\nfor s, t in schedule:\n    print(s, t)\nprint("PATROLS:", len(schedule))', false],
  ['c3m4', 'wrong: no upper', 'schedule = []\nfor piece in transmission.split(";"):\n    piece = piece.strip()\n    if piece:\n        _, s, t = piece.split(":")\n        schedule.append((s, t[:2] + ":" + t[2:]))\n        print(s, t[:2] + ":" + t[2:])\nprint("PATROLS:", len(schedule))', false],
  ['c4m1', 'canonical', 'def power_output(coils, watts, loss):\n    return coils * watts * (1 - loss / 100)\n\ndef reactor_status(temperature, critical):\n    if temperature >= critical:\n        return "CRITICAL"\n    return "NORMAL"\n\nprint(power_output(8, 2.5, 12))', true],
  ['c4m1', 'alt ternary', 'def power_output(c, w, l):\n    factor = 1 - l / 100\n    return c * w * factor\nreactor_status = lambda t, c: "CRITICAL" if t >= c else "NORMAL"', true],
  ['c4m1', 'wrong: print not return', 'def power_output(coils, watts, loss):\n    print(coils * watts * (1 - loss / 100))\n\ndef reactor_status(temperature, critical):\n    return "CRITICAL" if temperature >= critical else "NORMAL"', false],
  ['c4m1', 'wrong: missing function', 'def power_output(coils, watts, loss):\n    return coils * watts * (1 - loss / 100)', false],
  ['c4m2', 'canonical', 'def average(readings):\n    if not readings:\n        return 0.0\n    return sum(readings) / len(readings)\n\ndef calibrate(readings, offset=0.0):\n    result = []\n    for r in readings:\n        result.append(r + offset)\n    return result', true],
  ['c4m2', 'alt comprehension', 'def average(readings):\n    return sum(readings) / len(readings) if readings else 0.0\n\ndef calibrate(readings, offset=0.0):\n    return [r + offset for r in readings]', true],
  ['c4m2', 'wrong: mutates input', 'def average(readings):\n    if not readings:\n        return 0.0\n    return sum(readings) / len(readings)\n\ndef calibrate(readings, offset=0.0):\n    for i in range(len(readings)):\n        readings[i] += offset\n    return readings', false],
  ['c4m2', 'wrong: empty list crash', 'def average(readings):\n    return sum(readings) / len(readings)\n\ndef calibrate(readings, offset=0.0):\n    return [r + offset for r in readings]', false],
  ['c4m3', 'canonical', 'import math\n\nG = 9.81\n\ndef jump_distance(speed, angle_deg):\n    theta = math.radians(angle_deg)\n    return round(speed ** 2 * math.sin(2 * theta) / G, 2)\n\ndef flight_time(speed, angle_deg):\n    theta = math.radians(angle_deg)\n    return round(2 * speed * math.sin(theta) / G, 2)', true],
  ['c4m3', 'alt from import', 'from math import sin, pi\n\ndef jump_distance(v, a):\n    return round(v * v * sin(2 * a * pi / 180) / 9.81, 2)\n\ndef flight_time(v, a):\n    return round(2 * v * sin(a * pi / 180) / 9.81, 2)', true],
  ['c4m3', 'wrong: degrees as radians', 'import math\n\ndef jump_distance(speed, angle_deg):\n    return round(speed ** 2 * math.sin(2 * angle_deg) / 9.81, 2)\n\ndef flight_time(speed, angle_deg):\n    return round(2 * speed * math.sin(angle_deg) / 9.81, 2)', false],
  ['c4m3', 'wrong: no import', 'def jump_distance(speed, angle_deg):\n    return round(speed ** 2 * math.sin(2 * math.radians(angle_deg)) / 9.81, 2)\n\ndef flight_time(speed, angle_deg):\n    return 0', false],
  ['c4m4', 'canonical', 'def parse_reading(text):\n    try:\n        return float(text)\n    except ValueError:\n        return None\n\ndef read_all(texts):\n    result = []\n    for t in texts:\n        value = parse_reading(t)\n        if value is not None:\n            result.append(value)\n    return result\n\ndef check_pressure(p):\n    if p < 0:\n        raise ValueError("pressão negativa")\n    return p', true],
  ['c4m4', 'alt inline try', 'def parse_reading(text):\n    try:\n        value = float(text)\n    except ValueError:\n        value = None\n    return value\n\ndef read_all(texts):\n    return [v for v in map(parse_reading, texts) if v is not None]\n\ndef check_pressure(p):\n    if p >= 0:\n        return p\n    raise ValueError(p)', true],
  ['c4m4', 'wrong: no try', 'def parse_reading(text):\n    return float(text)\n\ndef read_all(texts):\n    return [float(t) for t in texts]\n\ndef check_pressure(p):\n    if p < 0:\n        raise ValueError("neg")\n    return p', false],
  ['c4m4', 'wrong: returns instead of raise', 'def parse_reading(text):\n    try:\n        return float(text)\n    except ValueError:\n        return None\n\ndef read_all(texts):\n    return [v for v in map(parse_reading, texts) if v is not None]\n\ndef check_pressure(p):\n    if p < 0:\n        return None\n    return p', false],
]

let bad = 0
for (const [id, label, code, shouldPass] of CASES) {
  const m = MISSIONS.find((x) => x.id === id)
  let firstFail = null
  for (const t of m.tests) {
    const r = run(code, t.inputs, t.preset, t.probes)
    const msg = r.error ? `${r.error.type}: ${r.error.message} → ${diagnose(r.error).fix}` : t.check(r)
    if (msg) {
      firstFail = `${t.label} :: ${msg.split('\n')[0]}`
      break
    }
  }
  const ok = (firstFail === null) === shouldPass
  if (!ok) bad++
  console.log(`${ok ? 'ok ' : 'BAD'} ${id} ${label.padEnd(24)} ${firstFail ? '✗ ' + firstFail : '✓ all tests pass'}`)
}
// every briefing example must run without an unexpected error
for (const m of MISSIONS) {
  for (const ex of [{ title: 'concept', code: m.concept.example, inputs: m.concept.exampleInputs }, ...m.examples]) {
    const r = run(ex.code, ex.inputs ?? [])
    if (r.error || r.timedOut) {
      bad++
      console.log(`BAD ${m.id} example "${ex.title}" → ${r.error?.type}: ${r.error?.message}`)
    }
  }
}
console.log(`checked examples of ${MISSIONS.length} missions`)
await vite.close()
console.log(bad ? `\n${bad} unexpected result(s)` : '\nall reference cases behave as expected')
process.exit(bad ? 1 : 0)
