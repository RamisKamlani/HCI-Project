// Adaptation engine – turns live interaction events into interface adaptations.
// Paper (Othman, Mohamad Ali & Lee 2026): strategy 5 "adaptation based on user capabilities" (R1),
// strategy 4 "just-in-time" support (R2, R4, R5), strategy 1 "multi-layered interface" / step-by-step (R3, R6).
// Version B shows every adaptation transparently (why + undo / accept-decline + "don't do this again").
// Version A runs the same rules in SHADOW mode: it only logs `adaptation_would_apply`, nothing changes.
// Pure logic, no React/DOM, so every rule is unit-tested in adaptation.test.ts.
import type { Prefs } from './prefs'

export type RuleId = 'R1' | 'R2' | 'R3' | 'R4' | 'R5' | 'R6'

export const RULES = {
  NEAR_PX: 32, // a mis-tap this close to a control counts as a near miss (R1)
  MISS_WINDOW_MS: 10_000, // R1: near misses must happen within this window…
  MISS_COUNT: 2, // …and this many of them
  BACKS: 2, // R3: back presses in one task
  ERROR_REPEAT: 2, // R4: same error message shown this many times
  RAGE_REPEATS: 2, // R5: repeated_tap events on one control (= 3 quick taps)
  GOOD_TASKS: 2, // R6: tasks in a row finished with few errors…
  GOOD_MAX_ERRORS: 1, // …meaning at most this many errors
  SHADOW_HINT_MS: 12_000, // R2 delay used for Version A's shadow log
} as const

export const ASSIST_PX = 24 // touch assist: a miss within this distance activates the nearest control
export const TREMOR_MS = 350 // tremor filter: a second tap on the same control within this time is ignored

export interface EngineEvent { eventType: string; screenId: string; targetId: string; detail: string; near?: number; t: number }

export type Action =
  | { rule: 'R1'; kind: 'apply'; patch: Partial<Prefs> } // bigger buttons + touch assist
  | { rule: 'R2' | 'R5'; kind: 'hint'; screen: string } // point at the next step
  | { rule: 'R3' | 'R6'; kind: 'offer'; patch: Partial<Prefs> } // ask first: guided mode / next layer
  | { rule: 'R4'; kind: 'explain'; errorId: string } // repeated error → fuller explanation

export class AdaptationEngine {
  private fired = new Set<RuleId>()
  private misses: number[] = []
  private backs = 0
  private errorCounts = new Map<string, number>()
  private rage = new Map<string, number>()
  private taskErrors = 0
  private goodTasks = 0
  private visit = 0 // screen visits; R2 fires at most once per visit
  private hintedVisit = -1

  constructor(private shadow: boolean) {}

  // Rules fire at most once per task (R2: once per screen visit) and never when the user muted them.
  private can(rule: RuleId, p: Prefs) {
    return !this.fired.has(rule) && (this.shadow || (p.autoAdapt && !p.mutedRules.includes(rule)))
  }
  private fire<A extends Action>(a: A): A { this.fired.add(a.rule); return a }

  event(e: EngineEvent, p: Prefs): Action | null {
    switch (e.eventType) {
      case 'task_start':
        this.fired.clear(); this.misses = []; this.backs = 0; this.errorCounts.clear(); this.rage.clear(); this.taskErrors = 0
        return null
      case 'screen_enter':
        this.visit++
        return null
      case 'mis_tap': {
        this.taskErrors++
        if (e.near === undefined || e.near > RULES.NEAR_PX) return null
        this.misses = [...this.misses.filter(t => e.t - t <= RULES.MISS_WINDOW_MS), e.t]
        const room = p.buttonLevel < 3 || !p.touchAssist
        if (this.misses.length >= RULES.MISS_COUNT && room && this.can('R1', p))
          return this.fire({ rule: 'R1', kind: 'apply', patch: { buttonLevel: Math.min(3, p.buttonLevel + 1) as Prefs['buttonLevel'], touchAssist: true } })
        return null
      }
      case 'back':
        this.taskErrors++
        if (++this.backs >= RULES.BACKS && !p.guided && this.can('R3', p))
          return this.fire({ rule: 'R3', kind: 'offer', patch: { guided: true } })
        return null
      case 'error_shown': {
        this.taskErrors++
        const n = (this.errorCounts.get(e.detail) ?? 0) + 1
        this.errorCounts.set(e.detail, n)
        if (n >= RULES.ERROR_REPEAT && this.can('R4', p)) return this.fire({ rule: 'R4', kind: 'explain', errorId: e.detail })
        return null
      }
      case 'repeated_tap': {
        this.taskErrors++
        const n = (this.rage.get(e.targetId) ?? 0) + 1
        this.rage.set(e.targetId, n)
        if (n >= RULES.RAGE_REPEATS && this.can('R5', p)) return this.fire({ rule: 'R5', kind: 'hint', screen: e.screenId })
        return null
      }
      case 'task_complete':
        this.goodTasks = this.taskErrors <= RULES.GOOD_MAX_ERRORS ? this.goodTasks + 1 : 0
        if (this.goodTasks >= RULES.GOOD_TASKS && p.layer < 3 && this.can('R6', p)) {
          this.goodTasks = 0
          return this.fire({ rule: 'R6', kind: 'offer', patch: { layer: (p.layer + 1) as Prefs['layer'] } })
        }
        return null
      case 'task_failed':
        this.goodTasks = 0
        return null
    }
    return null
  }

  // Called when the user has been idle on a screen for the hint delay.
  idle(screen: string, p: Prefs): Action | null {
    if (this.hintedVisit === this.visit) return null
    if (!this.shadow && (!p.hints || !p.autoAdapt || p.mutedRules.includes('R2'))) return null
    this.hintedVisit = this.visit
    return { rule: 'R2', kind: 'hint', screen }
  }

  hintDelay(p: Prefs) { return this.shadow ? RULES.SHADOW_HINT_MS : p.hintDelayMs }
}

// Where each screen's "next step" is, for hints (R2/R5). `chosen` = a ride type is already selected.
export function hintTarget(screen: string, chosen: boolean): { selector: string; key: string } | null {
  switch (screen) {
    case 'home': return { selector: '[data-id="btn-where-to"]', key: 'hint.home' }
    case 'where': case 'pickup': case 'destination': case 'g-pickup': case 'g-dest':
      return { selector: '.list.scroll', key: 'hint.list' }
    case 'ride-type': case 'ride': case 'g-ride':
      return chosen ? { selector: '[data-id="btn-confirm-ride"], [data-id="btn-next-ride"]', key: 'hint.ride.book' }
        : { selector: '.ride-options', key: 'hint.ride.choose' }
    case 'confirm': case 'g-confirm': return { selector: '[data-id="btn-confirm-ride"]', key: 'hint.confirm' }
    case 'privacy': return { selector: '[data-id="privacy-allow"]', key: 'hint.privacy' }
    case 'driver': return { selector: '.actions', key: 'hint.driver' }
    case 'scheduled': case 'complete': return { selector: '[data-id^="btn-done"]', key: 'hint.done' }
    default: return null
  }
}
