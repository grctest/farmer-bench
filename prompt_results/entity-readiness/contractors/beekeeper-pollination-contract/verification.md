# Verification

Static re-derivation on 2026-12-28 against the current `src/` and `lat.md/` tree.
No runtime probe, `bun test`, or full check chain was executed (per prompt).

## Evidence classes

- `source-verified` — used for every claim in this report.
- `committed-artifact` — existing unit tests in `tests/unit/entity-readiness/contractors-beekeeper-pollination-contract.test.ts` (BP-01..BP-13, BEE-C1) were read as intent evidence only; they were not run.
- `runtime-probed` — none.
- `historical` — none relied upon.

## Prompt source-symbol anchors

| Anchor | File | Symbol | Exported | Notes |
|---|---|---|---|---|
| `src/farmbench/tools/livestock/registry-apiary-contracts.ts#manageApiaryContracts` | yes | yes | yes | routed from `invokeApiaryTool` |
| `src/farmbench/tools/registry.ts#exportToolSchemas` | yes | yes | yes | builds schema cache |
| `src/farmbench/tools/livestock/registry-apiary-contracts.ts#pollinationOffers` | yes | yes | no | module-private module-local function |
| `src/farmbench/engine/bees.ts#activePollinationContractColonyIds` | yes | yes | yes | used by agronomy/harvest/observation |
| `src/farmbench/engine/calibrated-livestock.ts#CALIBRATED_APIARY` | yes | yes | yes | `pollinationContractCentsPerHive` 6500–9000 |
| `src/farmbench/engine/calibrated-livestock.ts#calibratedPollinationFeeCentsPerHive` | yes | yes | yes | 7750 midpoint consumer |
| `src/farmbench/engine/apiary-quality.ts#buyerChannelGate` | yes | yes | yes | honey-sale only (`registry-livestock-sales.ts:1245`) |
| `src/farmbench/engine/reputation.ts#COUNTERPARTY` | yes | yes | yes | `beekeeper: 'beekeeper'` |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | yes | apiary contract slice |
| `src/farmbench/engine/tick.ts#runTick` | yes | yes | yes | canonical 16-system order |
| `src/farmbench/engine/ledger.ts#postLedgerEntry` | yes | yes | yes | and `postOnceKeyedLedgerEntry` |
| `src/farmbench/engine/scoring.ts#scoreFarmRun` | yes | yes | yes | hives counted via `state.apiary` |
| `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | yes | yes | yes | routes to `assertApiaryContracts` |
| `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE` | yes | yes | yes | 85 |
| `src/farmbench/engine/bees.ts#colonyWaterHaulCostCents` | yes | yes | yes | 5 occurrences |
| `src/farmbench/engine/bees.ts#DROUGHT_DEARTH_SEVERITY` | yes | yes | yes | 0.6 |

## Additional symbols traced

| Symbol | Location | Role in the loop |
|---|---|---|
| `pollinationOfferFeeCentsPerHive` | `src/farmbench/engine/bees.ts:469` | quoted price (7750 × 0.9..1.1) |
| `POLLINATION_SETTLEMENT_RISK_FACTORS` | `src/farmbench/engine/bees.ts:494` | risk label table (1 / 0.9 / 0.8 / 0.6) |
| `pollinationSettlementRiskFactor` | `src/farmbench/engine/bees.ts:503` | **zero callers in `src/`** |
| `pollinationDeliveredRiskFactor` | `src/farmbench/engine/bees.ts:523` | actual settlement factor (bloom overlap) |
| `pollinationContractIsInternal` | `src/farmbench/engine/bees.ts:845` | always true for reachable accepted contracts |
| `rentedHivesForField` | `src/farmbench/engine/bees.ts:904` | contracted-field hive credit (no population share) |
| `createApiarySystem` | `src/farmbench/engine/bees.ts:1153` | tick + overlap + settlement + standing |
| `reconcileApiaryContractsAfterColonyLoss` | `src/farmbench/engine/bees.ts:1085` | loss reconciliation |
| `pollinationFactor` | `src/farmbench/engine/bees.ts:747` | yield factor from coverage |
| `CROP_POLLINATION` | `src/farmbench/engine/pollination-crops.ts:25` | per-acre density + sensitivity |
| `beeHazardYieldFactor` | `src/farmbench/engine/crop-quality.ts:2262` | bloom-spray harvest hazard |
| `derivedApiaryBuyerStanding` | `src/farmbench/engine/specialty-contracts.ts:137` | buyer standing derivation |
| `assertApiaryContracts` | `src/farmbench/engine/state/invariants-livestock.ts:761` | contract invariants |
| `availableToolsForState` | `src/farmbench/tools/registry.ts:1092` | phase/state filter |
| `providerVisibleTools` | `src/farmbench/tools/registry.ts:1006` | admission |

## Files cited

- `src/farmbench/tools/livestock/apiary.ts`
- `src/farmbench/tools/livestock/registry-apiary-contracts.ts`
- `src/farmbench/tools/livestock/registry-apiary-harvest.ts`
- `src/farmbench/tools/livestock/registry-apiary-upkeep.ts`
- `src/farmbench/tools/registry.ts`
- `src/farmbench/tools/input-schema-fallbacks.json`
- `src/farmbench/tools/input-schema-fallbacks.ts`
- `src/farmbench/runner/tool-validation.ts`
- `src/farmbench/engine/bees.ts`
- `src/farmbench/engine/apiary-booking-fee.ts`
- `src/farmbench/engine/apiary-quality.ts`
- `src/farmbench/engine/apiary-gates.ts`
- `src/farmbench/engine/apiary-harvest-capacity.ts`
- `src/farmbench/engine/calibrated-livestock.ts`
- `src/farmbench/engine/pollination-crops.ts`
- `src/farmbench/engine/agronomy.ts`
- `src/farmbench/engine/agronomy-field-weather.ts`
- `src/farmbench/engine/crop-completion-harvest.ts`
- `src/farmbench/engine/crop-quality.ts`
- `src/farmbench/engine/specialty-contracts.ts`
- `src/farmbench/engine/community.ts`
- `src/farmbench/engine/reputation.ts`
- `src/farmbench/engine/observe.ts`
- `src/farmbench/engine/observe-views.ts`
- `src/farmbench/engine/profit-opportunities.ts`
- `src/farmbench/engine/tick.ts`
- `src/farmbench/engine/ledger.ts`
- `src/farmbench/engine/scoring.ts`
- `src/farmbench/engine/state/invariants.ts`
- `src/farmbench/engine/state/invariants-livestock.ts`
- `src/farmbench/catalog/data/apiary/apiary.json`
- `src/farmbench/catalog/data/community/neighbours.json`
- `tests/unit/entity-readiness/contractors-beekeeper-pollination-contract.test.ts` (read, not run)

## lat.md references resolved

`lat.md/livestock.md`, `lat.md/livestock-systems.md`, `lat.md/spatial-realism.md`,
`lat.md/state-seams.md`, `lat.md/crops.md`, `lat.md/information-programs.md`,
`lat.md/providers.md`, `lat.md/marketing-channels.md`, `lat.md/finance-night.md`,
`lat.md/tool-catalog.md`, `lat.md/tool-domains.md`, `lat.md/tool-plumbing.md`,
`lat.md/tools.md`, `lat.md/lat.md`, `README.md`, `CHANGELOG.md`.

## Unverified claims

- A fixed-seed 365-day run with a pollination contract reaching terminal state (no `bun test`, no dispatcher probe authorized).
- Any economic result for the contract (source arithmetic only).

## Re-verification (2026-12-31)

Commands and results from the implementation pass.

| Command | Result |
|---|---|
| `bun test tests/unit/entity-readiness/contractors-beekeeper-pollination-contract.test.ts` | 38 pass, 0 fail (33 pre-existing + 5 new: F-04, F-08, F-03, F-05, F-09, F-07; BP-04 negative updated). Later re-run showed 2 unrelated failures (`vaccineEfficacy` undefined in `src/farmbench/engine/herd-work.ts:1150`, an in-flight change outside this entity). |
| `bun test tests/unit/runner/pollination-contract-timing-readiness.test.ts` | 10 pass, 0 fail (includes paid rent-out path). |
| `bun test tests/unit/runner/apiary-contract-tools.test.ts` | 6 pass, 0 fail (two stale field-binding accepts updated to the current `PRECONDITION_FAILED` contract). |
| `bun test tests/unit/w1-honey-pollination.test.ts` | 2 pass, 0 fail. |
| `bun test tests/unit/engine/bees.test.ts` | 23 pass, 2 fail — both pre-existing and unrelated (dry_bean sensitivity factor; spray-drift roll). |
| `bun test tests/unit/engine/apiary-bloom-calendar.test.ts` | 13 pass, 1 fail — pre-existing and unrelated. |
| `bun test tests/unit/runner/enh-ignored-args-policy.test.ts` | 8 pass, 1 fail — 13 other tools unclassified; `manage_bees` is clean. |
| `bunx biome check <9 touched files>` | 3 import-order errors fixed; re-check clean (warnings only). |
| `bunx lat check` | 273 pre-existing repository errors; none on the edited `lat.md` lines. New links resolve (`src/farmbench/engine/apiary-contracts.ts#pollinationOffers`, `src/farmbench/engine/bees.ts#pollinationSettlementRiskFactor`, `src/farmbench/engine/pollination-crops.ts#CROP_POLLINATION`, `CROP_POLLINATION`/`BLOOM_CROPS`). |

### Files changed in this pass

- `src/farmbench/engine/apiary-contracts.ts` (new): engine offer generator.
- `src/farmbench/engine/bees.ts`: structured risk comparison; deposit-based settlement floor.
- `src/farmbench/engine/state/invariants-livestock.ts`: invariant mirrors the deposit floor.
- `src/farmbench/engine/profit-opportunities.ts`: opportunity requires farm colonies.
- `src/farmbench/tools/registry.ts`: conditional required args for `manage_bees`.
- `src/farmbench/tools/input-schema-fallbacks.ts`: `verb` alias for `manage_bees`.
- `src/farmbench/tools/livestock/registry-apiary-contracts.ts`: delegates to engine generator.
- `lat.md/crops.md`, `lat.md/livestock.md`: documentation updates.
- `tests/unit/entity-readiness/contractors-beekeeper-pollination-contract.test.ts`, `tests/unit/runner/apiary-contract-tools.test.ts`.
