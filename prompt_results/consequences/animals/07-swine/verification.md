# Verification - swine

## Run identity

Seed `1`; ruleset `standard` per prompt (source note: `resolveRunConfig` resolves `realism_v1`);
observability `full`; detail `herd`; perturbation `baseline`; difficulty `standard`; stance
`pragmatist`; horizon 365 (730 persistent state). No runtime probe authorized.

## Design library read in this session

`lat.md/lat.md`, `lat.md/livestock.md`, `lat.md/livestock-systems.md`, `lat.md/tool-catalog.md`,
`lat.md/tools.md`, `lat.md/tool-plumbing.md`, `lat.md/tool-domains.md`,
`lat.md/nutrient-herd-detail.md`, `lat.md/enterprise-economics.md`,
`lat.md/environmental-systems.md`, root `README.md`, `CHANGELOG.md` (committed-artifact).

## Source-derived checks

- `src/farmbench/engine/livestock-processing.ts#swineCarcassGrade`, `#swineCarcassGradeForHerd`,
  `#processorDeliveryAcceptance`, `#withProcessorSlotBooking`, `#cullSettlementCents`.
- `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick` (swine manure wage, density,
  disease).
- `src/farmbench/engine/livestock-ration.ts#assessBunkSpace`, `#herdRationStatus`,
  `#assessCreepZone`, `#assessColdWetNewborn`.
- `src/farmbench/engine/grazing.ts#manureHandlingEconomics`, `#penManureZoneSpread`.
- `src/farmbench/engine/compliance.ts#sweepMmpDeadlines`.
- `src/farmbench/engine/livestock-husbandry.ts#advanceDisposalCompounding`.
- `src/farmbench/catalog/data/animals/animals.json` `swine` row (committed-artifact).

## Replay / year-boundary assertions

- Health, withdrawal, quarantine, manure and mortality debt survive day 365.
- Replacement/split herds cannot launder persisted stamps.

## Explicit non-re-probed statement

No tests, lint, typecheck, `lat check`, full checks, provider run or dispatcher probe were run.
