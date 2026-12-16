# Verification - beef cow-calf

## Run identity

Seed `1`; ruleset `standard` as requested by the prompt (source note: `resolveRunConfig` resolves
`realism_v1` and `individual` detail when no override is supplied); observability `full`; detail
`herd`; perturbation `baseline`; difficulty `standard`; stance `pragmatist`; horizon 365 days
(730 for carry-over). No runtime probe was authorized, so no seed was executed.

## Design library read in this session

`lat.md/lat.md`, `lat.md/livestock.md`, `lat.md/livestock-systems.md`, `lat.md/tool-catalog.md`,
`lat.md/tools.md`, `lat.md/tool-plumbing.md`, `lat.md/tool-domains.md`,
`lat.md/nutrient-herd-detail.md`, `lat.md/enterprise-economics.md`,
`lat.md/environmental-systems.md`, plus root `README.md` and `CHANGELOG.md`
(committed-artifact). Other lat.md pages were not read in full in this session; every claim in
this audit is anchored to source instead.

## Source-derived checks

- `src/farmbench/engine/livestock-reserves.ts#conditionDrift`, `#dailyMortality`,
  `#hungerTierForShare`, `#thirstTierForShare`, `#waterFreezeFraction`, `#reserveAlerts`.
- `src/farmbench/engine/livestock-tick-helpers.ts#settleMortality` (integer head + debt clamp).
- `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick` (dystocia, colostrum, mastitis,
  within-herd mortality, overstocking, manure wage guard).
- `src/farmbench/engine/livestock-disease.ts#advanceHerdDisease`, `#neighbourIntroductionMultiplier`.
- `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate`, `#LIVESTOCK_SALE_GATE_CODES`.
- `src/farmbench/engine/livestock-processing.ts#beefCarcassGradeForHerd`, `#calfCullGrade`,
  `#cullSettlementCents`, `#processorDeliveryAcceptance`.
- `src/farmbench/engine/livestock-cohorts.ts#cullClassForHerd`.
- `src/farmbench/engine/care.ts#careStatus`, `#penCleaningDueDays`.
- `src/farmbench/engine/livestock-nutrition.ts#resetColostrumForYear`, `#recordHerdBirth`.
- `src/farmbench/engine/livestock-husbandry.ts#advanceDisposalCompounding`.
- `src/farmbench/catalog/data/animals/animals.json` `beef_cow_calf` row (committed-artifact).

## Replay / year-boundary assertions

- No code path clears health, condition, disease, quarantine, withdrawal, treatment records,
  disposal keys or cull history at day 365 (symbol search over livestock modules).
- Colostrum counters are the exception: they clear at the next birth, not at rollover (FB-04).
- Disposal settlement keys persist in `ExtendedSystemsState.disposalCompoundedMovementIds`.

## Explicit non-re-probed statement

No `bun test`, lint, typecheck, `lat check`, full check chain, provider run or dispatcher probe was
executed. Runtime behaviour (actual seeded draws, head losses, cash postings) is not claimed.
