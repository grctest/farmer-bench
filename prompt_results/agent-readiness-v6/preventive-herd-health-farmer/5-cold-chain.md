# Stage 5 — Cold chain

Gate verdict: **Partially functional** (source-verified). Night wiring is
live (historical fix verified); fridge truth is synthetic until
materialised and excursions never recover.

## Evidence matrix

| Aspect | Mechanism | File:symbol | Evidence | Verdict |
|---|---|---|---|---|
| Night caller | `advanceHerdWorkNight` in runNightDomainPasses (labor-system.ts:844), reached owner-only (:932) and hired (:1425) paths | engine/labour-system.ts (labor-system.ts) runNightDomainPasses | source-verified | Pass |
| First-use materialisation | seam absent + powered → return state unchanged; absent + unpowered → check runs on synthetic | herd-work.ts:586-599 | source-verified | Partial (PHH-8) |
| Warming | powered: 4+round(noise·2) ∈[4,6]; unpowered: min(20, +4/night) | herd-work.ts:562-583 | source-verified | Partial |
| Excursion | temp ≥9 → excursions+1, cumulative, never reset/decay | herd-work.ts:573-580; vaccine-efficacy.ts:6-9 | source-verified | Partial |
| Efficacy consumer | programme vaccinate roll + stored record efficacy | herd-health-programme.ts:333-354 | source-verified | Pass |
| Alerts | herdWorkAlerts fridge excursion, enablingTool manage_herd_work | herd-work.ts:634-643 | source-verified | Pass |

## Trace

- **Night-live (verified):** `runNightDomainPasses` calls
  `advanceHerdWorkNight(next, clock, seed)` at labor-system.ts:844; that
  pass runs on owner-only farms (932) and hired farms (1425). The
  historical "runs from createLaborSystem" claim matches current source.
- **Synthetic fridge (PHH-8 confirmed):** `herdWorkFor` (herd-work.ts:106–117)
  returns `{fridgeTempC:4, fridgeExcursions:0,...}` for reads when seam
  absent. `advanceHerdWorkNight` (:594–596): seam absent **and powered →
  return state** (no materialisation). So a powered programme-only farm
  reports perfect 4°C/0 excursions forever in get_herd_status
  (foundation.ts:359–361) and manage_herd_work status — the observation
  cannot distinguish "monitored cold" from "never instrumented".
  First outage night: seam absent but unpowered → proceeds with synthetic
  current temp 4 → 8°C (<9, no excursion); second night 12°C → excursion.
  One free excursion-night of grace on first-ever outage. Medium.
- **Materialisation on vaccinate:** runHealthDiagnostic writes
  `herdWork: herdWorkFor(state)` into nextState when seam absent
  (programme.ts:324–332) before reading efficacy — a programme
  vaccination *does* instrument the fridge from then on (Night passes
  start recording). Partial mitigation, route-dependent.
- **Powered ceiling:** powered temp ∈ [4,6]°C by formula (:570–571) —
  excursion (≥9) is impossible while powered, regardless of heatwave.
  Plausible compressor behaviour; note fridge has no ambient term.
- **No recovery (Medium):** `fridgeExcursions` only increments
  (:579); `vaccineEfficacy = max(0, 1 − excursions·0.1)` (vaccine-efficacy.ts:7–8).
  Power returning resets temperature tonight but excursions persist
  forever: ten excursion nights → efficacy 0 permanently, every future
  vaccination roll fails (programme route) while husbandry route stores
  efficacy=1 records anyway (stage 4). No tool resets/replaces stock.
  The persona's "keeps the vaccine fridge cold" recovery arc is absent.
- **Alerts:** herdWorkAlerts emits high-severity fridge alert only when
  seam exists and temp ≥9 (:634–643) with enablingTool manage_herd_work —
  but manage_herd_work has no fridge-repair action (actions:
  schedule/weigh/trim/drench/status, registry/herd-work.ts:129–240);
  the named enabling tool cannot clear the condition except by waiting
  for power. Medium observability defect.
- Power authority: `powerAvailable(state)` (power-system.ts) — grid +
  generator state; not traced deeper (name-verified).

## Gate summary

Exposed ✓ (status surfaces) · Reachable ✓ · Executed ✓ Night-live ·
Effective — efficacy consumed, but synthetic-until-materialised and
irreversible · Observable — partial (perfect-fridge illusion pre-seam) ·
Settled n/a · Repeatable — excursions monotonically degrade.
