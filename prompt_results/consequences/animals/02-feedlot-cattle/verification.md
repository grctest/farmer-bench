# Verification - feedlot cattle

## Run identity

Seed `1`; ruleset `standard` per prompt (source note: `resolveRunConfig` resolves `realism_v1`
and `individual` detail without an override); observability `full`; detail `herd`; perturbation
`baseline`; difficulty `standard`; stance `pragmatist`; horizon 365 (730 carry-over). No runtime
probe authorized or executed.

## Design library read in this session

`lat.md/lat.md`, `lat.md/livestock.md`, `lat.md/livestock-systems.md`, `lat.md/tool-catalog.md`,
`lat.md/tools.md`, `lat.md/tool-plumbing.md`, `lat.md/tool-domains.md`,
`lat.md/nutrient-herd-detail.md`, `lat.md/enterprise-economics.md`,
`lat.md/environmental-systems.md`, root `README.md`, `CHANGELOG.md` (committed-artifact).

## Source-derived checks

- `src/farmbench/engine/livestock-processing.ts#beefCarcassGrade`, `#beefCarcassGradeForHerd`,
  `#processorDeliveryAcceptance`, `#withProcessorSlotBooking`, `#processorSlotLedgerKey`,
  `#processorDailyCapacity`, `#applyLateSaleDiscountCents`.
- `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate`.
- `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick` (manure wage guard, mastitis,
  overstocking).
- `src/farmbench/engine/livestock-husbandry.ts#advanceDisposalCompounding`.
- `src/farmbench/engine/care.ts#penCleaningDueDays`.
- `src/farmbench/engine/livestock-breeding.ts#FEEDLOT_NOT_BREEDABLE`.
- `src/farmbench/catalog/data/animals/animals.json` `feedlot` row (committed-artifact).

## Replay / year-boundary assertions

- Processor slot keys, treatment records, disease and pen stamps persist across rollover.
- No day-365 code path clears feedlot disease, withdrawal or pen condition.

## Explicit non-re-probed statement

No tests, lint, typecheck, `lat check`, full checks, provider run or dispatcher probe were run.
Seeded outcomes and cash postings are not claimed.
