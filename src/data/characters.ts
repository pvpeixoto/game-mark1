// Personagens que aparecem nos diálogos.
import type { CharacterId } from './types'

export interface Character {
  id: CharacterId
  name: string
  role: string
  /** Accent colour used for the name plate and portrait. */
  color: string
  glyph: string
}

export const CHARACTERS: Record<CharacterId, Character> = {
  stark: { id: 'stark', name: 'TONY STARK', role: 'engenheiro · prisioneiro', color: '#ff7a1a', glyph: 'TS' },
  yinsen: { id: 'yinsen', name: 'HO YINSEN', role: 'médico · companheiro de cela', color: '#e8c38a', glyph: 'YN' },
  raza: { id: 'raza', name: 'RAZA', role: 'Dez Anéis', color: '#ff2a3a', glyph: 'RZ' },
  system: { id: 'system', name: 'WORKSTATION', role: 'stark industries · offline', color: '#38d6ff', glyph: 'SI' },
  narrator: { id: 'narrator', name: '', role: '', color: '#9aa3ad', glyph: '' },
}
