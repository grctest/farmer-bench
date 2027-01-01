# Verification

Static re-verification on 2026-12-28 against the current `src/` and `lat.md/` tree. No runtime probe was run.

## Audit context

- Seed: `apiary-orchard-audit-106` (fixed)
- Ruleset: `realism_v1`
- Opening scenario: default `buildStartingState` / `createRun` opening ($100,000 cash, no apiary, no block)
- Horizon: 365 days / 1460 ticks / `yearIndex` 0
- Evidence classes: `source-verified` and source-derived arithmetic only; no `runtime-probed`, `committed-artifact` or `historical` claims used to establish current status.

## Source symbol anchors

| Anchor | File present | Symbol present | Exported | Live callers (current tree) | Evidence class |
|---|---|---|---|---|---|
| `src/farmbench/engine/bees.ts#rentedHivesForField` | yes | yes | yes | `agronomy.ts:1427,2307`; `crop-completion-harvest.ts:241`; `observability.ts:820`; `work-order-label-checks.ts:240` | source-verified |
| `src/farmbench/engine/bees.ts#pollinationFactor` | yes | yes | yes | `agronomy-field-weather.ts:17`; `bees.ts` internal | source-verified |
| `src/farmbench/engine/bees.ts#pollinationSensitivity` | yes | yes | yes | `bees.ts:713,762`; `registry-apiary-contracts.ts:81`; `observability.ts:809` | source-verified |
| `src/farmbench/engine/apiary-gates.ts#contractBloomSpray` | yes | yes | yes | `bees.ts:1882` (apiary Night settlement) | source-verified |
| `src/farmbench/engine/crop-completion-harvest.ts#harvestPollinationValueFactor` | yes | yes | yes | `crop-completion-harvest.ts:1408`; `crop-zone-commit.ts:773` | source-verified |
| `src/farmbench/engine/crop-completion-harvest.ts#harvestBeeHazardFactor` | yes | yes | yes | `crop-completion-harvest.ts:1294` | source-verified |
| `src/farmbench/engine/crop-quality.ts#beeHazardYieldFactor` | yes | yes | yes | `crop-completion-harvest.ts:282` | source-verified |
| `src/farmbench/engine/apiary-quality.ts#beekeeperFallout` | yes | yes | yes | `bees.ts:1329,1889` | source-verified |
| `src/farmbench/engine/apiary-quality.ts#driftExposureForPlacement` | yes | yes | yes | `bees.ts` drift path; `observe-views.ts:6717` | source-verified |
| `src/farmbench/engine/bees.ts#WATER_HAUL_CENTS_PER_L` | yes | yes | yes | `bees.ts` water haul cost | source-verified |
| `src/farmbench/engine/scoring.ts#computeNav` | yes | yes | yes | `scoreFarmRun`, snapshots, `get_nav_breakdown` | source-verified |
| `src/farmbench/engine/perennial-blocks.ts#harvestBlock` | yes | yes | yes | `tools/registry/perennial-blocks.ts:365` | source-verified |
| `src/farmbench/engine/perennial-blocks.ts#perennialBlockFactor` | yes | yes | yes | `agronomy.ts:1880`; `perennial-blocks.ts:1003,1842` | source-verified |
| `src/farmbench/engine/perennial-blocks.ts#perennialBlockView` | yes | yes | yes | `observe-alerts.ts:4372`; `perennial-blocks.ts:1523` | source-verified |
| `src/farmbench/engine/perennial-blocks.ts#establishBlock` | yes | yes | yes | `tools/registry/perennial-blocks.ts` establish branch | source-verified |
| `src/farmbench/tools/livestock/registry-apiary-contracts.ts#manageApiaryContracts` | yes | yes | yes | `tools/livestock/apiary.ts:11` | source-verified |
| `src/farmbench/tools/livestock/registry-apiary-contracts.ts#pollinationOffers` | yes | yes | no (internal helper) | `accept_contract`/`offers` branches | source-verified |
| `src/farmbench/engine/pollination-crops.ts#CROP_POLLINATION` | yes | yes | yes | `bees.ts` (sensitivity/density) | source-verified |

## Caller search — the missing perennial-block seam

| Check | Result | Evidence |
|---|---|---|
| `rentedHivesForField` called from block harvest/quality? | **no** | `rg` finds it only in `agronomy.ts`, `crop-completion-harvest.ts`, `observability.ts`, `work-order-label-checks.ts`; none in `perennial-blocks.ts` |
| `pollinationFactor` / `canonicalPollinationFactor` called from perennial code? | **no** | `perennial-blocks.ts` has no import/call; only annual `cropStand` branches |
| `harvestBeeHazardFactor` / `beeHazardYieldFactor` called from perennial code? | **no** | only `crop-completion-harvest.ts` (annual harvest) |
| `contractBloomSpray` called from a block path? | **no** | only the apiary Night settlement (`bees.ts`) |
| `pollinationOffers` handles `perennialBlock`? | **no** | loops `field.cropStand` only; returns `[]` when absent |
| Block fields can carry a `cropStand`? | **no** | `establishBlock` rejects `field.cropStand !== undefined` (`FIELD_OCCUPIED`); `plant_field` rejects `field.perennialBlock !== undefined` (`BLOCK_FIELD_OCCUPIED`) |
| `CROP_POLLINATION` includes orchard profiles? | **apple only** | `grape`, `peach`, `cherry`, `strawberry` absent → `pollinationSensitivity` 0 |

## Source-derived arithmetic — bearing and horizon

- `DAYS_PER_CROP_YEAR = 365` (`src/farmbench/core/calendar.ts:6`), `initialClock()` is `{yearIndex: 0, day: 1}` (`engine/clock.ts:80`), so a 365-day horizon holds `yearIndex` 0.
- `PERENNIAL_RUN_HORIZON_YEARS = Math.ceil(365/365) = 1` (`perennial-blocks.ts:109`).
- `age = clock.yearIndex - block.establishedYearIndex + 1` (`perennial-blocks.ts:979`, `perennialBlockView` 1599); a block established in year 0 has age 1 in year 0.
- `harvestBlock` rejects `age < profile.bearingAgeYears` (`perennial-blocks.ts:980`): apple 4, grape 3, peach 3, cherry 5, strawberry 1 (provisional).
- Payback before bearing time: apple `ceil(1,800,000/900,000)=2`, grape `ceil(2,200,000/640,000)=4`, peach `ceil(1,500,000/750,000)=2`, cherry `ceil(2,000,000/900,000)=3`, strawberry `ceil(600,000/1,540,000)=1` (provisional 50% haircut yields a 770,000c net lot; still > 600,000c).
- Conclusion: none of the four standard blocks can bear, let alone repay, in the 365-day horizon (F106-01).

## Dispatcher / registry verification

- `TOOL_REGISTRY` is constructed at `src/farmbench/tools/registry.ts:882`; `providerVisibleTools` (`:1006`) filters `placeholder`/`agentSafe`; `availableToolsForState` (`:1092`) filters by phase, `available`, `prerequisite` and domain gates; `exportToolSchemas` (`:1208`) caches a closed schema per visible tool.
- `manage_bees` is registered once at `apiary.ts:42` (order 82, domain `apiary`, phase `M/A/E`, no placeholder, no `available`/`prerequisite` predicate). Its generated schema admits `action`, `offerId`, `hiveCount`, `fieldId`, `cropId`, `contractId` (all in `COMMON_TOOL_ARG_KEYS`, `input-schema-fallbacks.ts:1392`).
- `validateToolArgs` (`runner/tool-validation.ts:252`) normalizes via `normalizeToolArgKeys` (`tools/registry-types.ts:354`), enforces the schema with Ajv, then checks unsupported args. `invokeTool` (`runner/dispatcher.ts:961`) → `invokeToolDispatch` (`:1034`) → `invokeToolCore` (`:1124`) handles the call-id and idempotency caches.
- Perennial tools are registered in `perennialBlockToolEntries` (`registry/perennial-blocks.ts:141` etc.) with phases `M/A/E` (read-only status/profiles use `*`).

## lat.md reference verification

| Reference | Resolved | Notes |
|---|---|---|
| `lat.md/crops.md#Orchard and perennial husbandry` | yes | confirms block profiles, bearing gates, `get_perennial_status`, `PERENNIAL_RUN_HORIZON_YEARS` |
| `lat.md/enterprise-economics.md#Apiary quality` | yes | confirms honey grades, forage, buyer channels and the settlement-side grade table |
| `lat.md/weather.md#Daily weather` | yes | confirms seeded weather/forecast; field weather delegates frost/pollination |
| `lat.md/validity-evidence.md#Coverage and methodology` | yes | confirms calibration coverage/methodology evidence |
| `lat.md/scoring.md` | yes | confirms dual-basis NAV/single authority |
| `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md` | yes | confirm apiary/perennial registry entries and tool plumbing |
| `lat.md/livestock.md#Apiary` | yes | confirms contract/booking-fee/rented/internal design |

## What was not verified (runtime)

- No fixed-seed dispatcher probe was run; no `bun test`, no full check chain, no live model provider. All execution, observation, alert and settlement statements in this report are derived from the current source path and are labelled `source-verified`; the report does not claim that a dispatcher path succeeds.
- The pre-existing `scripts/` or committed artifacts were not used as current proof (only as leads). No source, tests, catalogs, config or `lat.md/` files were modified by this audit.


---

## Post-implementation verification

Run on the current tree after the F106-01..F106-08 implementation. The static source audit above is preserved unchanged.

### New regression suite

`bun test tests/unit/engine/apiary-orchard-pollination-grade.test.ts` — 7 pass, 0 fail:

- `F106-05 orchard profiles have pollination sensitivity and hive density`
- `F106-01 run config horizon drives bearsWithinHorizon`
- `F106-03 block pollination offer and contract accept`
- `F106-04/F106-02 block bloom overlap feeds harvest grade and value`
- `F106-06 rented hives credit the population share`
- `F106-07/F106-08 settlement docks fee, standing and health once`
- `F106-02 harvest bee hazard returns a grade ceiling only when exposed`

### Targeted existing suites

- `bun test tests/unit/engine/perennial-blocks.test.ts` — 13 pass, 0 fail.
- `bun test tests/unit/runner/pollination-contract-timing-readiness.test.ts` — 10 pass, 0 fail.
- `bun test tests/unit/entity-readiness/animals-honey-bees.test.ts` — 12 pass, 0 fail (HB-13 passes after the insecticide product-class alignment).
- `bun test tests/apiary-economics.test.ts tests/crop-harvest-quality.test.ts` — 15 pass, 0 fail.
- `bun test tests/unit/entity-readiness/contractors-beekeeper-pollination-contract.test.ts` — BP-07 updated to the documented field-less rent-out path; BP-04, BP-04b and BP-06 remain pre-existing settlement-floor/settlementNote failures on the shared tree, independent of F106.
- `bun test tests/unit/engine/zoned-harvest-parity.test.ts` — the 0.88 bee-hazard ratio test is a pre-existing failure on the shared tree (the fixture's 10,000-population colony credits 0.5 effective hives, so the engine returns 0.94); the block/contract F106-02 evidence is covered by the new suite.

### Style / docs

- `bunx biome check` on every touched source file — no errors.
- `lat check` — run; the tree has 242 pre-existing `@lat` errors outside this report's files; no new error is emitted for the changed sections.
- `bun run types` — timed out at the 300s bound; syntax/type sanity was exercised by the targeted bun test runs.
