# 02 — Deadlines

Trace severity-scaled 24–72 hour deadlines, late fines, and the difference
between routine disposal and realism-gated compounding.

Evidence class: **source-verified**. Runtime not re-probed.

## Constants and math

| Symbol | Location | Value / formula |
|---|---|---|
| `DEAD_STOCK_DEADLINE_MIN_HOURS` / `MAX` | `src/farmbench/engine/waste-system.ts` | `24` / `72` |
| `deadStockConditionSeverity` | `waste-system.ts` | disease severity if present, else `(100 - healthPct)/100`, else `0.5` (midpoint) |
| `deadStockDeadlineHours` | `waste-system.ts` | `round(24 + 48 * severity)` |
| `deadStockCompliance` | `waste-system.ts` | `hoursElapsed <= deadlineHours` |
| `LATE_DISPOSAL_FINE_CENTS` | `src/farmbench/engine/livestock-husbandry.ts` | `15_000` |
| `DISPOSAL_COMPOUND_BASE_CENTS` | `livestock-husbandry.ts` | `1_500` |
| `DISPOSAL_COMPOUND_GROWTH_PER_LATE_DAY` | `livestock-husbandry.ts` | `1.5` |
| `DISPOSAL_COMPOUND_CAP_CENTS` | `livestock-husbandry.ts` | `30_000` |
| `DISPOSAL_COMPOUND_OUTBREAK_PER_LATE_DAY` / `CAP` | `livestock-husbandry.ts` | `0.03` / `0.25` |
| `DISPOSAL_COMPOUND_DEADLINE_DAYS` | `livestock-husbandry.ts` | `2` (disclosure only) |
| `DISPOSAL_COMPOUND_PATHOGEN` | `livestock-husbandry.ts` | `'enteric'` |
| `NOTICE_TO_COMPLY_DAYS` / daily fine | `waste-system.ts` | `14` / `500` |

## Trace

| Element | Source symbol | Behaviour | Evidence |
|---|---|---|---|
| Clock used | `waste-system.ts#deadStockDeadlineHours` | day-granular only: callers compute `(clock.yearIndex*365+day - deathOrdinal) * 24`, so the "hour" window is evaluated in 24 h steps | source-verified |
| Per-herd disposal clock | `livestock-husbandry.ts#disposalClock` | called by `husbandry_task task=dispose`; uses the **latest** outstanding death (`Math.max`), default severity 0.5 (handler passes no health/disease), returns `DISPOSAL_OK` / `DISPOSAL_LATE` / `DISPOSAL_ROUTINE` + fine | source-verified |
| Night stale clock | `livestock-husbandry.ts#staleDisposalClock` | uses herd `healthPct`/`disease.severity`, **latest** outstanding death (`Math.max`), `daysLate = max(1, floor(daysSinceDeath - deadlineDays))` | source-verified |
| Night compounding | `livestock-husbandry.ts#advanceDisposalCompounding` called by `finance/lifecycle-night.ts#disposalCompoundingNight` from `finance-system.ts#createFinanceSystem` | charges `disposalCompoundCharge(daysLate)` per stale herd per Night; no ruleset branch; opt-out only if `extendedSystems.enableDisposalCompounding === false` | source-verified |
| Late fine | `tools/registry/animal-care.ts` (`husbandry_task` dispose branch) | if `disposalClock.code === 'DISPOSAL_LATE'`: `payCost(15_000, 'losses')` and `-2` health | source-verified |
| Dead-stock gate for notice | `predation.ts#deadStockDisposalGate` | oldest outstanding death via `reduce(min)`; `overdue = oldestAgeHours > deadlineHours`; only runs for predation-registered herds | source-verified |
| Compounding deadline | `livestock-husbandry.ts#disposalCompoundingPreview` | exposes `deadlineDays=2`, `daysLate`, `wouldBeChargeCents`, `entericPressure` | source-verified |

## Routine vs compounding

- **Routine:** within the severity deadline, a disposal records a `dispose` care
  duty and charges the method fee only (`husbandry_task`: 2 500 care fee + 5 000
  render or 1 500 compost; `manage_predation`: 1 800 render / 400 compost / 600
  bury). No fine, no compounding.
- **Late (user-initiated):** `husbandry_task task=dispose` after the window
  charges `LATE_DISPOSAL_FINE_CENTS` (15 000) via `payCost`, plus `-2` health.
  `manage_predation action=dispose` **does not** apply this late fine — it pays
  the method fee only.
- **Neglected (automatic):** every Night past the deadline,
  `advanceDisposalCompounding` posts `fines`/`cash` via `payOrAccrue`, records a
  neighbour complaint (`-12` standing), rolls an `enteric` outbreak on the
  `disposal.avian` stream with `outbreakProbability = min(0.25, 0.03*daysLate)`,
  and stamps `DISPOSAL_COMPOUND`. Charge is `min(30_000, round(1_500*1.5^daysLate))`
  per stale herd per Night.
- **Ruleset gate:** `RulesetId` is now the sole literal `'realism_v1'`
  (`advanced-systems-state.ts`); there is **no** ruleset branch in
  `advanceDisposalCompounding`, and the default is compounding **on**. The
  `disposalCompoundingNight` doc comment still says "realism-gated inside"
  (Low, doc drift). See F8/F9.

## Findings at this stage

- **F2 (High):** both `disposalClock` and `staleDisposalClock` value the
  backlog by `Math.max` (the newest outstanding death), not the oldest. With an
  older carcass still undisposed, the window can read as compliant (no fine, no
  compounding) even though `deadStockDisposalGate` reports `overdue`. Fix:
  use the oldest remaining death (matching `deadStockDisposalGate`).
- **F7 (Low, technical):** the `disposalClock` note text says "left past the
  72 h rule" regardless of the computed 24–72 h deadline, and the
  `husbandry_task` late check uses the default severity 0.5 while the Night
  `staleDisposalClock` uses herd health/disease severity — the two checks can
  disagree for a sick flock.
- **F9 (Low):** the hour window is evaluated in whole-day steps, so a 24 h and
  a 38 h deadline are indistinguishable; correctness relies on day grain.

## Gate assessment

- Exposed: pass (constants and readouts reachable).
- Effective: **partial** — the deadline exists and is charged, but it is priced
  against the wrong death on a backlog (F2), and the two severity inputs differ (F7).
- Observable: pass (`disposalCompoundingPreview`, `DEAD_STOCK_OVERDUE`,
  `get_observation.sales.disposal`).
- Durability: **partial** — the pairing that proves disposal is not durable
  past 20 care records (F1, see 03/04).
