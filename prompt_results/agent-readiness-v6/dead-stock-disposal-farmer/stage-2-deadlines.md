# Stage 2 — Deadlines (dead-stock farmer)

**Stage verdict: Partially functional.** Severity-scaled 24–72 h deadlines, the flat late fine and the compounding ladder all compute correctly, but the ruleset gate is not disclosed to the agent (DS-03).

## Evidence matrix

| Claim | Source symbol / file | Evidence class | Status |
|---|---|---|---|
| Severity-scaled deadline 24–72 h | `deadStockDeadlineHours` `engine/waste-system.ts:239` | source-verified | pass |
| Late fine = 15,000 cents | `LATE_DISPOSAL_FINE_CENTS` `engine/livestock-husbandry.ts:1327` | source-verified | pass |
| Stale clock detection, ordinals/multiple deaths | `disposalClock:1334`, `staleDisposalClock:1425` | source-verified | pass |
| Compounding gated on realism_v1 or hidden seam, undisclosed | `advanceDisposalCompounding:1490-1497` | source-verified | DS-03 (Medium) |
| Deadline surfaced before charges | observation disposal slice `engine/observe.ts:1574-1584` | source-verified | pass |

## Complete trace

- **Public tools / schema:** `get_observation` (disposal slice), `husbandry_task task=dispose`, `manage_predation action=dispose`.
- **Registration / availability:** `animalCareToolEntries` `tools/registry/animal-care.ts:1897`; `predationToolEntries` `tools/registry/predation.ts:23`; `operationsToolEntries` `tools/registry/operations.ts:72`.
- **Handler → engine:** death stamp → `disposalClock:1334` → `staleDisposalClock:1425` → `disposalCompoundCharge:1464` (cap `DISPOSAL_COMPOUND_CAP_CENTS:1407`).
- **Scheduler / Night caller:** `disposalCompoundingNight` `engine/finance/lifecycle-night.ts:47` (called at `engine/finance-system.ts:136`).
- **Persisted state / invariants:** disposal ordinals and death movement history; waste/predate notices bounded by waste cap.
- **Observation / alert:** `deadlineHours`/`daysSinceDeath` published; gate kind NOT published (DS-03).
- **Ledger / NAV:** flat fine posts on late disposal; compounding posts Night fine builder; isolated `disposal.avian` stream in `core/rng.ts#RNG_STREAMS` (source-verified).
- **Repeatability:** ordinals pair deaths to disposals across cycles; year-boundary rollover handled.

**DS-03 (Medium):** `advanceDisposalCompounding` no-ops for `standard` unless the hidden `enableDisposalCompounding` seam is set, and no tool reports which ladder applies. Fix: expose the active gate in the disposal observation slice and `get_waste_status`. Positive regression: a realism_v1 run discloses compounding active. Negative: a standard run discloses flat-fine-only.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. **Partially functional** — still-open finding(s) DS-03 map to this stage (see `findings-and-fixes.md`). Implementation context: New/relevant symbols: `src/farmbench/engine/livestock-husbandry.ts#DISPOSAL_COMPOUND_DEADLINE_DAYS`, `src/farmbench/engine/waste-system.ts#pollutionRiderPremiumCents`.
Changed files: `src/farmbench/engine/livestock-husbandry.ts`, `src/farmbench/engine/waste-system.ts`, `src/farmbench/engine/automation.ts`, `src/farmbench/tools/registry/animal-care.ts`. Historical stage analysis above is retained; no runtime probe was run.
