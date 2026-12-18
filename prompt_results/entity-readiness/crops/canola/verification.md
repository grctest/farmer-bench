# Verification — canola (source-verified re-run)

## What was read (source-first)

- Prompt in full: `prompts/plan-prompt/crops-08-canola.md`.
- All non-test Markdown directly under `lat.md/` (focus: `crops.md`,
  `crop-operations.md`, `catalog.md`, `catalog-domains.md`, `land-water.md`,
  `weather.md`, `nutrient-herd-detail.md`, `scheduler.md`, `machinery-labor.md`,
  `marketing-channels.md`, `events-markets.md`, `finance.md`, `tool-catalog.md`,
  `tool-domains.md`, `tool-plumbing.md`, `tools.md`), plus root `README.md` and
  `CHANGELOG.md`. `lat.md/tests/**` and `lat.md/.cache/**` excluded. `plans/` and
  `deferred/` were not used to establish status.
- Current source traced for every named symbol (see stage documents): catalog
  identity/seed/GDD/price (`catalog/data/crops/canola.json`, `catalog/schemas.ts`,
  `catalog/crops.ts`, `catalog/seed-populations.ts`), rotation/legume boundary
  (`engine/crop-quality.ts`, `engine/crop-zones.ts`, `engine/field-history.ts`),
  nutrition (`engine/nutrient-demand.ts`, `engine/crop-nutrients.ts`,
  `engine/yield.ts`, `engine/soil.ts`), phenology/weather/pollination
  (`engine/phenology.ts`, `engine/agronomy.ts`, `engine/bees.ts`,
  `engine/agronomy-field-weather.ts`, `engine/weather.ts`), timing
  (`engine/timing-curves.ts`), harvest (`engine/harvest.ts`,
  `engine/harvest-moisture.ts`, `engine/crop-completion.ts`,
  `engine/crop-completion-harvest.ts`, `engine/machinery.ts`), storage
  (`engine/drying.ts`, `engine/storage-logistics.ts`), sale/settlement
  (`engine/market-sale-paths.ts`, `engine/elevator.ts`,
  `engine/specialty-contracts.ts`, `engine/market-system.ts`), observability
  (`tools/registry/observability.ts`, `engine/observe*.ts`), and invariants/
  ledger/scoring (`engine/state/invariants.ts`, `engine/ledger.ts`,
  `engine/scoring.ts`, `engine/tick.ts`).
- Prior report in this folder read as a **historical lead** only; no prior claim
  was accepted as current status.

## Configuration recorded

- Seed `1` (declared fixed seed, not re-probed), ruleset `realism_v1`, canonical
  `standard` opening, 365-day horizon, four phases per day.
- No live model provider / LLM API invoked.

## What was NOT done (operator constraints)

- No `bun test`, test harness, full check chain, or CI check.
- No fixed-seed dispatcher probe (no operator authorization); runtime behavior
  was **not re-probed**. All stage results rest on static file/symbol evidence.
- No committed artifact (reference baseline, golden shard, dated report) was
  treated as proof of current runtime behavior; these are dated evidence only.
- No source, test, catalog, config or `lat.md/` file was modified. Only the
  report markdown files in this folder were written.

## Evidence-class legend used in stage documents

- **source-verified** — derived by reading current source/docs and tracing live
  call sites in this session.
- **committed-artifact** — shipped dated artifact (provenance/reference) cited
  as evidence of the published number, not of today's runtime success.
- **runtime-probed** — none in this audit.
- **historical** — prior-report lead, explicitly not used to establish status.

## Source-derived conclusions (no runtime claim)

- The legume-credit exclusion is a **negative claim verified from its live
  predicate**: `LEGUME_QUALITY_CREDIT_INELIGIBLE_SUCCESSORS` keys on the
  successor crop (`canola`), and the N-credit table/harvest writer key on the
  terminated/harvested crop; no broad oilseed-category match exists. A soybean,
  alfalfa or cover-mix predecessor cannot grant canola the +2% quality bonus or
  an automatic N credit simply because canola is an oilseed.
- The 0.65 stand fraction and the `fs25_boosted` hive boost are applied to the
  yield/settlement math, not merely emitted as notices.
- Caller price keys cannot reach settlement; every sale outlet routes through
  `settledLotPriceCents`. Grades, moisture, dockage, shrink, liens and spoilage
  are persisted on the lot and priced from that persisted truth.
- Stage 13 remains **not verifiable**: source-only arithmetic can prove the
  canola harvest window (Jul 25–Aug 15) and day-140 final planting sit inside
  the 365-day horizon, but cannot prove a fixed-seed run reaches terminal state
  or that the hive pays for itself. Economic viability is not established.

## Verification result

Overall **Partially functional**; technical support for the canola life cycle
is source-verified across stages 1–12, stage 13 is not verifiable, and economic
viability is not established. Open findings: 0 Critical, 0 High, 0 Medium,
5 Low (see `findings-and-fixes.md`).
