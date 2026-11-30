# Stage 4 — Breeding and health

Audit frame: `--seed 1` (recorded, not executed) · `standard` · `herd` · default opening · 365 days. Evidence **source-verified** unless labelled; runtime not re-probed.

Stage verdict: **Fully functional by source**.

## Scope

`manage_livestock action=breed|parturition|colostrum|treat|report_disease|standstill_status`, routine `castrate`/`tag_id` skill gates, `manage_herd_work` weigh/drench, species windows, gestation/litter progression, withdrawal, quarantine and reportable standstills.

## Evidence matrix

| Gate | Current-source evidence | Exact source symbol | Class | Verdict |
|---|---|---|---|---|
| Exposed | Breeding/health actions map to real handler branches; `give_colostrum` retained as alias only if registered. | `src/farmbench/tools/livestock/registry-livestock.ts#manageLivestock`; `registry-livestock-followups.ts#manageLivestockFollowups` | source-verified | Pass |
| Reachable | Species windows and operator skill gate actions; standstill state gates movement/sale. | `src/farmbench/engine/livestock-breeding.ts#BREEDING_WINDOWS`; `src/farmbench/engine/routine-husbandry.ts#applyRoutineProcedure` | source-verified | Pass |
| Executed | Treatment records, disease state and weigh sessions are persisted through live handlers. | `src/farmbench/engine/livestock-health.ts#recordTreatment`; `src/farmbench/engine/livestock-disease.ts#advanceHerdDisease`; `src/farmbench/engine/herd-work.ts#runWeighSession` | source-verified | Pass |
| Effective | Colostrum timing, withdrawal and quarantine change real state consumed by sale gates. | `src/farmbench/engine/livestock-nutrition.ts#giveColostrum`; `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` | source-verified | Pass |
| Observable / recoverable | Standstill status and care-due notices name next enabling tools. | `src/farmbench/engine/observe.ts#buildObservation` | source-verified | Pass |
| Settled / durable | Treatment/procedure costs post once; records survive tick/year boundary. | `src/farmbench/engine/ledger.ts#postLedgerEntry` | source-verified | Pass |
| Repeatable / economical | Second breeding/health cycle structurally available; economics not probed. | README.md | committed-artifact | Not verifiable |

## Complete trace

- **Public tool / action and schema:** the eight named actions plus aliases; schema admits herd id, species-specific fields and skill where required.
- **Registration / availability predicate:** livestock domain active; aliases normalized; skill checked at handler.
- **Handler:** `manageLivestock` dispatches to husbandry/followups/depth branches; disease/reportable branches call engine functions.
- **Engine mutation:** breeding/litter records, treatment/withdrawal records, disease standstill and weigh-session state persisted.
- **Scheduler / Night caller:** disease progression and standstill release run in Night/livestock tick.
- **Persisted state / invariants:** `assertLivestock` validates records and ids after mutation.
- **Observation / alert:** care-due, standstill and withdrawal notices with enabling tools.
- **Ledger / NAV / settlement:** treatment and procedure costs posted once.

## Positive path

Breed a sow inside the species window, record farrowing and timed colostrum, treat a ailment with withdrawal tracking, then clear standstill before sale.

## Negative / guard path

Out-of-window breeding, missing skill or active standstill returns a specific rejection; no treatment/sale mutation occurs.

## Findings raised in this stage

None. See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence caveat

Source-only at `b170effb`; runtime **not re-probed**.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional in current source (no open finding maps to this stage). Current relevant symbols: `src/farmbench/engine/livestock-breeding.ts#thiConceptionPenalty`, `src/farmbench/engine/livestock-breeding.ts#gestationLossProbability`, `src/farmbench/engine/livestock-welfare.ts#WELFARE_MINIMUM_STANDARD`, `src/farmbench/engine/livestock-husbandry.ts#DISPOSAL_COMPOUND_DEADLINE_DAYS`. Historical stage analysis above is retained; no runtime probe was run.
