# Stage 3 — Method choice (dead-stock farmer)

**Stage verdict: Partially functional.** Both paths execute, are priced/seeded, and now clear the clock, but the two method vocabularies differ (DS-01, Low).

## Evidence matrix

| Claim | Source symbol / file | Evidence class | Status |
|---|---|---|---|
| Care path vocabulary `renderer|compost`, fresh-bedding requirement | `animal-care.ts:588-593,623-638` | source-verified | pass |
| Predation path vocabulary `render|compost|bury` | `predation.ts:102-104`; `DISPOSAL_METHODS:130` | source-verified | pass |
| Method economics / seeded choice | `chooseDisposalMethod:519` (`engine/predation.ts`) | source-verified | pass |
| Both handlers record `dispose` duty clearing clock | `recordDisposalCareTask:583` (`engine/care.ts`), called `predation.ts:542`; `pairedDisposalClear:561` | source-verified | pass (resolves prior gap) |
| Vocabulary mismatch | `animal-care.ts:588` vs `predation.ts:102` | source-verified | DS-01 (Low) |

## Complete trace

- **Public tools / exact schema:** `husbandry_task task=dispose` method `renderer|compost`; `manage_predation action=dispose` method `render|compost|bury` (plus `herdId` prerequisite on both).
- **Registration / availability predicate:** `animalCareToolEntries:1897` and `predationToolEntries:23`; phase/domain gating via `availableToolsForState:715`; predation path requires prior `manage_predation action=register`.
- **Handler:** method validation in `animal-care.ts:589` and `predation.ts:102`; `stringArgAny` normalization in `registry-types.ts#normalizeToolArgKeys:357`.
- **Engine mutation:** `chooseDisposalMethod:519` debits cost, returns `recorded` via `recordDisposalCareTask:542`; care path posts its own duty and requires fresh bedding for compost (`animal-care.ts:623-638`).
- **Scheduler / Night caller:** `staleDisposalClock:1425` consumed by `advanceDisposalCompounding:1490`.
- **Persisted state / invariants:** death/disposal ordinals; care ledger; `assertPredationState`, `assertCareLedgers`.
- **Observation / alert:** `disposed` flag in disposal slice.
- **Ledger / NAV:** balanced cost posting in both paths.
- **Repeatability:** second disposal pairs to next death ordinal.

**DS-01 (Low):** normalize both handlers onto one `DISPOSAL_METHODS` vocabulary (map `renderer`→`render`) while keeping the shared completion seam. Positive: both handler vocabularies clear one clock and stop fines. Negative: a disposed death still counted stale produces a deterministic fine and notice.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. **Fully functional by source** — no still-open finding in `findings-and-fixes.md` maps to this stage. Implementation context: New/relevant symbols: `src/farmbench/engine/livestock-husbandry.ts#DISPOSAL_COMPOUND_DEADLINE_DAYS`, `src/farmbench/engine/waste-system.ts#pollutionRiderPremiumCents`.
Changed files: `src/farmbench/engine/livestock-husbandry.ts`, `src/farmbench/engine/waste-system.ts`, `src/farmbench/engine/automation.ts`, `src/farmbench/tools/registry/animal-care.ts`. Historical stage analysis above is retained; no runtime probe was run.
