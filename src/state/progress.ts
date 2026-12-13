// Regra de desbloqueio das missões.
import { MISSIONS } from '../data/chapters'
import type { MissionRecord } from './store'

/** A mission is playable when it is completed or it is the first unfinished one. */
export function isMissionUnlocked(id: string, missions: Record<string, MissionRecord>) {
  if (missions[id]?.completed) return true
  const firstOpen = MISSIONS.find((m) => !missions[m.id]?.completed)
  return firstOpen?.id === id
}
