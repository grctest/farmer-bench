# Stage 4 — Embryo transfer (advanced-reproduction farmer)

**Stage verdict: Partially functional.** Embryo transfer is priced, seeded, records both sides and now emits a unique id, but its canonical id arguments are missing from the provider schema (AR-01).

## Evidence matrix

| Claim | Source symbol / file | Evidence class | Status |
|---|---|---|---|
| `transferEmbryo` with species compatibility, distinct owned herds, open recipient, donor accounting, seeded success, cost | `engine/advanced-reproduction.ts:314`; `EMBRYO_TRANSFER_SUCCESS:68` (0.5) | source-verified | pass |
| Unique transfer id | `advanced-reproduction.ts:360` (`ET-${yearIndex}-${day}-${recipientHerdId}-${n+1}`) | source-verified | pass (resolves prior gap) |
| Records on both sides (donor EPDs, recipient `embryoDonorGenetics`, forecastOnly parturition) | `transferEmbryo:314-405` | source-verified | pass |
| Handler aliases `donorId`/`recipientId` but provider schema omits canonical ids | `tools/registry/advanced-reproduction.ts:57-74`; `input-schema-fallbacks.ts:493-495` (only donorId/recipientId in V4 list; no canonical keys) | source-verified | AR-01 (High) |

## Complete trace

- **Public tools / exact schema:** `transfer_embryo` handler reads `donorHerdId`/`donor_id`/`donorId` and `recipientHerdId`/`recipient_id`/`recipientId`.
- **Registration / availability predicate:** `advancedReproductionToolEntries:16`, phase `M/A/E`; `availableToolsForState:715`.
- **Handler → engine:** `transferEmbryo(state, donorHerdId, recipientHerdId, clock, seed)` via `stringArgAny` at `:57-74`.
- **Scheduler / Night caller:** no Night caller at transfer; recipient's `breeding.daysBred` advanced by `advanceHerdGestation`.
- **Persisted state / invariants:** donor/recipient records, unique transfer id; `assertStateInvariants:115`, `assertExpansionState`.
- **Observation / alert:** transfer status in `get_advanced_reproduction_status`.
- **Ledger / NAV:** balanced fee posting; herd value from persisted genetics.
- **Repeatability:** distinct owned herds and unique ids support repeat cycles.

**AR-01 (High, transfer half):** add canonical id keys to the per-tool schema entry so the exported closed schema admits them. Positive: `exportToolSchemas()` admits every handler spelling. Negative: unknown keys still rejected.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. **Partially functional** — still-open finding(s) AR-01 map to this stage (see `findings-and-fixes.md`). Implementation context: New/relevant symbols: `src/farmbench/engine/livestock-breeding.ts#thiConceptionPenalty`, `src/farmbench/engine/livestock-breeding.ts#gestationLossProbability`.
Changed files: `src/farmbench/engine/livestock-breeding.ts`, `src/farmbench/tools/input-schema-fallbacks.ts`, `src/farmbench/tools/livestock/registry-livestock.ts`, `src/farmbench/engine/livestock-cohorts.ts`. Historical stage analysis above is retained; no runtime probe was run.
