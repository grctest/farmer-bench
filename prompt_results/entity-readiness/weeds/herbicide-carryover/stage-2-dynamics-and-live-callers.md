# Stage 2 — Dynamics and live callers

**Result: Partially functional (static gates pass; execution/repeatability not
re-probed).**

## Complete trace

| Element | Current-source fact | Evidence class |
|---|---|---|
| Public tool / action | No mutation tool for decay; it is a system pass. The only agent lever is time (`end_day`/`reflect` previews owned by `clockToolEntries`, dispatcher applies the advance) and a completed `spray_field` that stamps residue. | source-verified |
| Exact schema | `decayHerbicideCarryover(current, organicMatterPct, days = 1)`; `advanceWeedSeedbank({current, escaped, controlled, coverCrop, days?})`. | source-verified |
| Registration / availability | Engine helpers exported on `public/engine.ts#decayHerbicideCarryover` (line 448) and `engine-production.ts` (line 69); not registered as a tool (pure helper), so registry parity is not applicable. | source-verified |
| Handler | `src/farmbench/engine/soil.ts#decayHerbicideCarryover` line 1338: validates finite non-negative inputs, `daily = Math.min(0.5, 0.02 + organicMatterPct * 0.006)`, returns `Math.max(0, Math.min(1, current * (1 - daily) ** days))`. Matches the prompt formula exactly. | source-verified |
| Engine mutation | `src/farmbench/engine/agronomy.ts` lines 1493–1497 computes `herbicideCarryover` for every field/tick from `field.herbicideCarryover ?? DEFAULT_HERBICIDE_CARRYOVER` and `field.soil.organicMatterPct`, with `days = 1 / AGRONOMY_TICKS_PER_DAY`; line 1572 writes it into the replacement field. | source-verified |
| Scheduler / Night caller | Live in `agronomy.ts`, which is a registered system in `systems.ts#createStandardSystems`; the call is **not gated to Night** — it runs on all four phases/day (one quarter-day of decay each), so Night is included. `#AGRONOMY_TICKS_PER_DAY = 4` (line 444). The function JSDoc says "Nightly" while the caller is per-tick; see HC-04 note in findings. | source-verified |
| Persisted state / invariants | `herbicideCarryover` on `FieldState`; bounded 0..1 by `assertFieldChemicalState` (invariants.ts line 701) after each `runTick`. | source-verified |
| Observation / alert | Decay is referenced in the carryover alert message ("decayed by decayHerbicideCarryover") at `observe-alerts.ts` line 2577; the numeric trajectory is not published (only current residue). | source-verified |
| Ledger / NAV settlement | Decay itself posts nothing; by lowering residue it changes the two live yield factors (Stages 4/8). | source-verified |
| Exact source symbol | `soil.ts#decayHerbicideCarryover`, `agronomy.ts` lines 1481–1497 and 1572, `yield.ts#soilMemoryYieldFactor`. | source-verified |

## Arithmetic (source-derived)

- `AGRONOMY_TICKS_PER_DAY = 4`; applying `(1 − daily)^(1/4)` four times yields
  exactly one daily factor `(1 − daily)`. At opening OM 3%: `daily = 0.038`,
  daily survival `0.962`; 365 days → `0.962^365 ≈ 6.7 × 10⁻⁷`.
- A full-rate spray stamps 0.25 (crop-operations.ts line 1170), so the residue
  falls below the 0.4 alert threshold immediately and below ~0.01 after ~85
  days. Late-season sprays (day ≥ 360) carry ~0.2 into the next year.

## Evidence matrix

| Claim | Source symbol | Evidence class |
|---|---|---|
| Formula matches prompt | `soil.ts#decayHerbicideCarryover` line 1352 | source-verified |
| Live writer in agronomy changes persisted soil state | `agronomy.ts` lines 1493–1497, 1572 | source-verified |
| Writer is Night-inclusive (per-tick, 4/day) | `agronomy.ts#AGRONOMY_TICKS_PER_DAY` line 444 | source-verified |
| Booked carryover is capped and invariant-checked | `crop-operations.ts` line 1167; `invariants.ts` line 701 | source-verified |

**Gates:** Exposed pass (engine helper, not a tool); Reachable pass; Executed
static pass (handler is called by a registered system); Effective pass;
Observable pass (current value only); Settled/durable pass; Repeatable/economical
not re-probed.
