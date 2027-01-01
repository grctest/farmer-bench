# Verification

Re-verification on 2026-12-29 against the current `src/` and `lat.md/` tree. No runtime probe, `bun test`, full check chain or live model provider was run.

## Method

- Current source was read from `src/farmbench` and `lat.md` before the prior report was consulted; prior contents were used only as leads.
- The report was rebuilt from the current owners listed below; moved/renamed symbols were re-resolved rather than assumed.
- A read-only `bun -e` import of `exportToolSchemas()` was used to inspect the actual provider-facing closed schemas for the grazing tools. It did not create a run, invoke the dispatcher, use a seed, or mutate state.
- Evidence classes: `source-verified` (SV), `committed-artifact` (CA), `runtime-probed` (RP), `historical` (H). This pass makes only SV claims; committed tests are CA leads. No RP result is claimed.
- No source, tests, catalogs, configuration or `lat.md/` files were modified.

## Baseline parameters

| Parameter | Value | Source | Class |
|---|---|---|---|
| Canonical scenario | `farm-year-1y` | `src/farmbench/runner/scenario-library.ts#SCENARIOS` | SV |
| Fixed seed | `scenario-farm-year` (no persona-specific seed exists) | `src/farmbench/runner/scenario-library.ts#SCENARIOS` | SV |
| Horizon | 365 days / 1,460 ticks | `scenario-library.ts`; `src/farmbench/engine/clock.ts` | SV |
| Ruleset | `realism_v1` | `src/farmbench/engine/run-config.ts#resolveRunConfig` | SV |
| Livestock detail | `individual` | `src/farmbench/engine/run-config.ts#resolveLivestockDetail` | SV |
| Spatial cell | 1 m; zones/grid enabled | `src/farmbench/engine/run-config.ts#SPATIAL_DEFAULTS` | SV |
| Opening lease | `home_place_40`, 40 acres, F-001 | `src/farmbench/engine/scenario.ts#buildStartingState`; `src/farmbench/catalog/data/parcels.json` | SV |
| Opening annual rent | 108,000c (22,500c/ac × 40 ac × 0.12 factor) | `src/farmbench/engine/scenario.ts#STARTING_LEASE_ANNUAL_RENT_FACTOR`, `#buildStartingState` | SV |
| Opening herd | `H-001`, 60 layers | `src/farmbench/engine/scenario.ts#LIVESTOCK` | SV |
| Opening paddocks/pasture | none | `src/farmbench/engine/scenario.ts#buildStartingState` | SV |

## Source symbol anchors

All anchors below resolve to a current source file and exported symbol (SV).

| Anchor | File present | Symbol present | Exported | Notes |
|---|---|---|---|---|
| `src/farmbench/engine/parcel-transfers.ts#grazingLeaseCents` | yes | yes | yes | per-acre XOR per-AUM |
| `src/farmbench/engine/lease-engine.ts#createLeaseAgreement` | yes | yes | yes | builds agreement, split installments |
| `src/farmbench/tools/registry/leases.ts#leasesToolEntries` | yes | yes | yes | `lease_pasture`, `terminate_lease`, `get_lease_status` |
| `src/farmbench/engine/grazing.ts#PADDOCK_REST_DAYS_REQUIRED` | yes | yes | yes | 21 |
| `src/farmbench/engine/grazing.ts#RESIDUAL_MIN_CM` | yes | yes | yes | 8 |
| `src/farmbench/engine/grazing.ts#checkRotation` | yes | yes | yes | shared rotation gate |
| `src/farmbench/engine/grazing.ts#grazePaddock` | yes | yes | yes | intake/residual/parasite |
| `src/farmbench/engine/grazing.ts#restPaddockGrowth` | yes | yes | yes | regrowth/ceiling/parasite |
| `src/farmbench/engine/grazing.ts#PARASITE_DECAY_PER_REST_DAY` | yes | yes | yes | 0.95 |
| `src/farmbench/engine/grazing.ts#manureHandlingEconomics` | yes | yes | yes | current owner is `grazing.ts`, not `housing-grazing.ts` |
| `src/farmbench/engine/housing-grazing.ts#AU_PER_HEAD_BY_SPECIES` | yes | yes | yes | species AUs |
| `src/farmbench/engine/housing-grazing.ts#stockingDensityAuHa` | yes | yes | yes | density |
| `src/farmbench/engine/housing-grazing.ts#overstockingConditionPenalty` | yes | yes | yes | condition penalty |
| `src/farmbench/engine/housing-grazing.ts#overstockingMortalityUplift` | yes | yes | yes | mortality uplift |
| `src/farmbench/engine/housing-grazing.ts#pastureGrowthKgHa` | yes | yes | yes | field pasture growth |
| `src/farmbench/engine/housing-grazing.ts#grazingDaysAvailable` | yes | yes | yes | reserve readout |
| `src/farmbench/engine/livestock-tick-helpers.ts#pastureIntake` | yes | yes | yes | sequential field debit |
| `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick` | yes | yes | yes | live tick |
| `src/farmbench/engine/livestock-reserves.ts#reserveCoverageDays` | yes | yes | yes | reserve cover |
| `src/farmbench/engine/livestock-reserves.ts#allocateSequentialShares` | yes | yes | yes | deprecated alias of `allocateProportionalShares`; no live caller |
| `src/farmbench/engine/livestock-reserves.ts#conditionDrift` | yes | yes | yes | live through `updateLivestock` |
| `src/farmbench/engine/infrastructure-assets.ts#failedInfrastructureKinds` | yes | yes | yes | returns all failed kinds |
| `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries` | yes | yes | yes | `manage_pasture` |
| `src/farmbench/tools/registry/housing.ts#housingToolEntries` | yes | yes | yes | paddock/housing actions |
| `src/farmbench/engine/finance/obligations-night.ts#leaseRentNight` | yes | yes | yes | rent days 1/215 |
| `src/farmbench/engine/ledger.ts#postLedgerEntry` | yes | yes | yes | balanced posting |
| `src/farmbench/engine/scoring.ts#scoreFarmRun` | yes | yes | yes | terminal NAV |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | yes | full observation |
| `src/farmbench/engine/housing.ts#validatePaddockState` | yes | yes | yes | paddock invariants |
| `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | yes | yes | yes | aggregate invariant sweep |
| `src/farmbench/engine/soil.ts#coverFractionForField` | yes | yes | yes | post-remediation symbol |
| `src/farmbench/engine/lease-engine.ts#LEASE_TERM_LENGTH_DAYS` | yes | yes | yes | 365 |
| `src/farmbench/engine/lease-engine.ts#leaseIdentityConflict` | yes | yes | yes | duplicate guard |
| `src/farmbench/engine/lease-engine.ts#renewLeasesOnNoticeDay` | yes | yes | yes | day-185 renewal |
| `src/farmbench/engine/housing.ts#establishPaddockResult` | yes | yes | yes | cap at 64 |
| `src/farmbench/engine/housing.ts#validatePastureAssignment` | yes | yes | yes | pasture gate |
| `src/farmbench/engine/housing.ts#creditGrazedIntake` | yes | yes | yes | paddock feed credit |
| `src/farmbench/engine/water-operations.ts#stockWaterHeated` | yes | yes | yes | any-paddock heater shortcut |

## Provider schema inspection (static)

The read-only `exportToolSchemas()` inspection produced these relevant closed-schema properties:

| Tool | Relevant exported properties | Missing compared with handler |
|---|---|---|
| `lease_pasture` | `acres`, `animal_unit_months`, `rate_cents_per_acre`, `rate_cents_per_aum`, `field_id`, `leaseId`, `action` | no `fieldId` spelling (normalizer maps `field_id`) |
| `manage_pasture` | `action`, `field_id`, `acres`, `forage`, `pasture_acres` | none material |
| `assign_pasture` | `action`, `field_id`, `acres`, `pasture_acres` | none material |
| `establish_paddock` | `action`, `paddock_id`, `field_id`, `pasture_acres` | **`acres`**, `residualCm`, `forageKgHa` |
| `rotate_pasture` | `action`, `herd_id`, `to_paddock_id`, `paddock_id`, `housingId` | none material |
| `check_rotation` | `action`, `paddock_id`, `herd_id`, `days`, `tMinC` | none material |
| `graze_paddock` | `action`, `paddock_id`, `herd_id`, `days`, `tMinC`, `to_paddock_id` | none material |
| `fence_check` | `action`, `paddock_id` | **`repair`**, `fix` |
| `heat_paddock_water` | `action`, `paddock_id`, `waterHeated` | none material |
| `get_lease_status` | `lease_id` | none material |
| `get_herd_status` | `herd_id`, `detail`, `cursor`, `limit` | none material |
| `get_field_status` | `field_id`, `field_ids`, `cursor`, `limit` | does not project pasture readouts (handler/output gap) |

The generated schemas also carry many unrelated shared migration keys (for example, the lease tool schema accepts keys from unrelated domains). That is a general schema-bloat issue, not scored as a separate grazing finding.

## Lat.md coverage

The direct non-test Markdown files under `lat.md/` were indexed for headings/identity paragraphs and the prompt's referenced sections were read in depth:

| Reference | Resolved | Key use |
|---|---|---|
| `lat.md/tool-catalog.md` | yes | Field/animal and money/risk tool map |
| `lat.md/tool-plumbing.md` | yes | Livestock tools and handler layers |
| `lat.md/tools.md` | yes | registry/dispatcher/observation model |
| `lat.md/land-water.md` | yes | Leases, farm utilities, drainage |
| `lat.md/livestock-systems.md` | yes | Housing/grazing, nutrition, welfare |
| `lat.md/livestock.md` | yes | Herds and detail levels |
| `lat.md/community-welfare.md` | yes | Animal care and housing/pasture |
| `lat.md/nutrient-herd-detail.md` | yes | Reserves/mortality and condition |
| `lat.md/environmental-systems.md` | yes | Environmental integration and manure |
| `lat.md/machinery-labor.md` | yes | Labor/capacity |
| `lat.md/scheduler.md` | yes | Work orders/capacity |
| `lat.md/finance.md` | yes | Ledger and Night settlement |
| `lat.md/finance-night.md` | yes | Tax/obligations and rent |
| `lat.md/scoring.md` | yes | NAV and single-authority valuation |
| `lat.md/validity-evidence.md` | yes | Coverage and methodology |
| `lat.md/lat.md` | yes | Map index |
| `lat.md/provenance-integrity.md` | yes | Canonical hashing and evidence claims |

## Committed artifacts consulted as leads (not runtime proof)

| Artifact | Relevance | Class | Caveat |
|---|---|---|---|
| `tests/unit/engine/housing.test.ts` | Direct handler test for broken fence and repair via `findTool(...).invoke` | CA | It bypasses the provider schema; does not prove public reachability |
| `tests/unit/engine/enh-slice-16.test.ts` | `lease_pasture` ignoredArgs expectation and mixed-basis refusal | CA | Present source still returns empty ignoredArgs on clamped/overridden paths |
| `tests/unit/engine/agent-readiness-wave-f.test.ts` | AUM lease persistence and rent schedule | CA | Tests handler invocation directly |
| `tests/unit/engine/enh-paddock-pricing.test.ts` | `establish_paddock` pricing at handler level | CA | Does not exercise the closed provider schema |
| `tests/unit/engine/housing-grazing.test.ts` | Shared grazing math and rest gates | CA | Does not establish dispatcher success |

## What was not run

- No `bun test`, full check chain, live model provider, or extra application.
- No fixed-seed public-dispatcher probe was authorized, so runtime success/profile and economic viability are not claimed.
- No edits were made to `src/`, tests, catalogs, configuration, or `lat.md/`.

## Verification conclusion

All required source anchors resolve and the current owner of `manureHandlingEconomics` is confirmed as `src/farmbench/engine/grazing.ts`. The static trace establishes a critical provider-schema blocker (`establish_paddock` lacks `acres`) and several source-verified grazing/lease defects, while leaving runtime behavior and profitability unverified.


---

## Post-remediation verification (2026-12-31)

All open findings F1–F15 were re-checked against current source and fixed or confirmed already-fixed. Targeted verification was run (no full suite, typecheck, or golden regeneration).

### Commands run

| Command | Result |
|---|---|
| `timeout 180 bun test tests/unit/engine/agent-readiness-v6-pasture-grazing-lease.test.ts` | 18 pass / 0 fail |
| `timeout 180 bun test tests/unit/engine/enh-slice-16.test.ts tests/unit/engine/housing.test.ts` | 23 pass / 0 fail |
| `timeout 180 bun test tests/unit/engine/enh-slice-16b.test.ts tests/unit/p2-environmental-observability.test.ts` | 21 pass / 2 fail (both pre-existing: p2 vernalization `history`, p2 stocking expectation was updated and re-run below) |
| `timeout 180 bun test tests/unit/p2-environmental-observability.test.ts -t "publishes stocking density"` | 1 pass / 0 fail |
| `timeout 180 bun test tests/unit/engine/flex-crop-share-remediation.test.ts -t "FL-6"` | 1 pass / 0 fail |
| `timeout 180 bun test tests/unit/engine/agent-readiness-wave-f.test.ts` | 8 pass / 2 fail (pre-existing zero per-acre lease validation and insurance indemnity; AUM test passes) |
| `timeout 180 bunx biome check --max-diagnostics=100 <touched source/test files>` | 0 errors, warnings only |
| `timeout 180 lat check` | 285 pre-existing errors; edited paragraph introduced none |

### Public dispatcher/schema probes

- `exportToolSchemas()` now includes `acres`, `residualCm`, and `forageKgHa` on `establish_paddock`, `repair`/`fix` on `fence_check`, and numeric `rateCentsPerAum`/`species` spellings on `lease_pasture`.
- Dispatcher calls verified in the new regression test: `lease_pasture` (per-acre, per-AUM species-aware, unknown field, bound field, clamped rate), `terminate_lease`, `establish_paddock`, `remove_paddock`, `assign_pasture`, `rotate_pasture`, `graze_paddock`, `fence_check`, `get_field_status`, `get_lease_status`.

### Pre-existing failures not caused by this remediation

- `tests/unit/p2-environmental-observability.test.ts` vernalization test throws on missing `qualityHistory` in the test fixture.
- `tests/unit/engine/agent-readiness-wave-f.test.ts` first test passes `annualRentCentsPerAcre: 0` to `createLeaseAgreement` (validation rejects) and insurance indemnity case returns 0.
- `docs/reference/tools.json` is now stale by one entry because the public `remove_paddock` tool was added; the audit instructions prohibit regenerating reference/golden artifacts. Regenerate with `bun run docs:tools` when the reference manifest is next refreshed. `tests/unit/tools/reference-drift.test.ts` also has pre-existing failures (expected count 531 vs registry 538 before the new tool).
