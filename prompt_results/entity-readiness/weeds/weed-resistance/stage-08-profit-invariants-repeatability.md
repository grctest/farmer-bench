# Stage 8 — Profit, invariants and repeatability — `weed-resistance`

Resistance changes spray efficacy and therefore crop quality and harvest value, and it persists across a repeat season. There is no resistance invariant, no NAV bucket and no resistance-specific economic evidence in the committed reference artifact. Technical support and economics are reported separately.

## Evidence matrix

| Claim | Evidence class | Status | Source |
|---|---|---|---|
| Resistance degrades `fieldPestQuality` via spray efficacy | source-verified | PASS | src/farmbench/engine/agronomy.ts:502-506, :1059 |
| Ladder cost posts once per completed weed order | source-verified | PASS | src/farmbench/engine/agronomy.ts#weedCompletionCharges:342-366, :1509-1526 |
| Work-order streak persists across year boundary | source-verified | PASS | src/farmbench/engine/scenario.ts:561; clock.ts:118-130 |
| No resistance invariant or NAV bucket | source-verified | FINDING (Medium) | src/farmbench/engine/state/invariants.ts:98; src/farmbench/engine/scoring.ts#scoreFarmRun:930 |
| Committed reference has no resistance counterfactual | committed-artifact | FINDING (Medium) | README.md:3-5; CHANGELOG.md; docs/reference/scripted-year-baseline.json |

## Full trace

- **Public tool/action + exact schema.** Full season via `spray_field`/`start_work_order`/`scout_field`/`harvest_field`/`sell_spot`; schemas validated at dispatch.
- **Registration and availability predicate.** All single-registered and provider-visible.
- **Handler.** Sprays stamp mode of action; weed passes grant relief; booking gate refuses at 0.9.
- **Engine mutation.** Resistance → spray efficacy → crop quality → graded lot value; ladder cost posts to cash.
- **Scheduler/Night caller.** `runTick` (tick.ts:80-106) on all ticks; `assertStateInvariants` after each.
- **Persisted state and invariants.** Work orders persist; no resistance bound assertion.
- **Observation/alert.** Scout only (stage 6).
- **Ledger/NAV settlement.** Mechanical ladder cost posts; resistance effect is indirect through grade. No separate NAV line.
- **Exact source symbols.** agronomy.ts:502-506, :1059, :342-366, :1509-1526; scenario.ts:561; clock.ts:118-130; tick.ts#runTick:80; invariants.ts:98; scoring.ts#scoreFarmRun:930.
- **Evidence class.** source-verified for wiring; committed-artifact for reference claims; runtime not re-probed.

## Gate notes

Technical support: **partial** (quality settlement live; increments/invariant/NAV gaps). Economic support: **not verifiable** source-only. Repeatability: analytical only.

## Stage verdict

**Partially functional** — mechanically repeatable and quality-settled; economic and invariant coverage incomplete.
