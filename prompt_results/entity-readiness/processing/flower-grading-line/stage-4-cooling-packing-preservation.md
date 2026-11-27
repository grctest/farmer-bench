# Stage 4 — Cooling and packing quality preservation

Verdict: **Not functional**. Generic postharvest lines have trim loss and generic grade upgrades, but no flower line consumes persisted temperature/RH or packaging state and no live caller preserves (or degrades) a bunch grade through cooling/packing.

## Seven gates

| Gate | Result | Basis |
|---|---|---|
| Exposed | Fail | No flower cool/pack action |
| Reachable | Fail | No flower batch |
| Executed | Fail | No cool/pack mutation |
| Effective | Fail | No shelf-life preservation |
| Observable and recoverable | Fail | No warm-step degradation notice |
| Settled and durable | Fail | No persisted holding state |
| Repeatable and economical | Fail | No second packed lot |

## Evidence matrix

| Claim | Source symbol (file:line) | Observed behavior | Class |
|---|---|---|---|
| Postharvest processing is live | `src/farmbench/engine/postharvest.ts#processHarvestLot:370` | Trims loss and upgrades generic grade within daily capacity | source-verified |
| Generic cooling profiles exist | `src/farmbench/engine/postharvest.ts#POSTHARVEST_LINES:29` | `hydro_cooler`/`forced_air_cooler`, kg/day, `valuePremiumPct` | source-verified |
| Stored quality is live | `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality:935` | Grain/forage bands; no bunch cool/pack band | source-verified |
| Design intent requires preservation | `lat.md/crop-operations.md:47-52` | Postharvest lines preserve/upgrade grade generically | committed-artifact |

## Full trace

1. **Public tool/action + schema.** No flower cool/pack arguments.
2. **Registration / availability.** Generic registry only.
3. **Handler.** `processHarvestLot:370` handles kg produce, not bunches.
4. **Engine mutation.** No flower holding or packaging stamp.
5. **Scheduler / Night caller.** No flower decay caller.
6. **Persisted state + invariants.** No shelf-life field for flowers.
7. **Observation / alert.** No warm-step warning.
8. **Ledger / NAV settlement.** No packaging cost.
9. **Exact symbols / evidence class.** Source rows **source-verified**, doc rows **committed-artifact**.

## Findings

FGRD-05, FGRD-06 and FGRD-07 (High). Fix: implement grade→cool→pack stages for the flower line with persisted temperature/RH and packaging state, a live nightly caller that degrades a warm/skipped cool, and a cull that packing cannot upgrade. See `findings-and-fixes.md`.
