# Verification — `sugar_beet`

## Read (source-first)

Design docs (non-test markdown directly under `lat.md/`, excluding `lat.md/tests/**` and
`lat.md/.cache/**`): `crops.md`, `crop-operations.md`, `land-water.md`, `weather.md`,
`nutrient-herd-detail.md`, `scheduler.md`, `machinery-labor.md`, `marketing-channels.md`,
`events-markets.md`, `finance.md`, `tool-catalog.md`, `tool-domains.md`, `tool-plumbing.md`,
`tools.md`, plus root `README.md` and `CHANGELOG.md` where present. `plans/` and `deferred/`
were not used to establish status.

Source files read/searched (current code):

- Catalog: `catalog/data/crops/sugar_beet.json`, `catalog/data/grain-handling.json`,
  `catalog/data/equipment.json`, `catalog/data/markets/markets.json`,
  `catalog/data/products/seed.json`, `catalog/data/certifications/certifications.json`,
  `catalog/crops.ts`, `catalog/schemas.ts` (via re-exports), `catalog/seed-populations.ts`,
  `catalog/loader.ts`, `catalog/provisional.ts`/`source-register.ts` (via guide).
- Tools: `tools/registry.ts`, `tools/registry-types.ts`, `runner/dispatcher.ts`,
  `runner/tool-validation.ts`, and registry modules `observability.ts`, `field-work.ts`,
  `storage.ts`, `markets.ts`, `markets-tool-sell-spot.ts`, `markets-specialty.ts`,
  `market-channels.ts`, `community.ts`, `logistics.ts`, `quotes.ts`, `machinery.ts`,
  `inputs.ts`, `w3-read-tools.ts`.
- Engine: `crop-quality.ts` (full), `timing-curves.ts` (planting/final-planting/contract),
  `phenology.ts`, `yield.ts`, `crop-nutrients.ts`, `nutrient-demand.ts`, `soil.ts`,
  `soil-grading.ts`, `weather.ts`, `agronomy.ts`, `harvest.ts`, `harvest-moisture.ts`,
  `crop-completion.ts`, `crop-completion-harvest.ts`, `crop-zone-commit.ts`, `crop-zones.ts`,
  `market-sale-paths.ts` (full), `elevator.ts`, `markets.ts`, `grade-discounts.ts`,
  `storage-logistics.ts`, `drying.ts`, `field-history.ts`, `application-constraints.ts`,
  `specialty-contracts.ts`, `observe.ts`, `observe-views.ts`, `observe-alerts.ts`,
  `observe-views-slices.ts`, `tick.ts`, `ledger.ts`, `scoring.ts`, `state/invariants.ts`,
  `state/storage-state.ts`, `state/field-state.ts`, `scheduler/machine-capability.ts`,
  `scheduler/carry-over.ts`, `scheduler/index.ts`, `scheduler/work-orders.ts`.

Prior report (`prompt_results/.../sugar-beet/`, files dated earlier) was read as a
**historical lead only**, never as current-status evidence.

## Configuration / persona

Declared seed `sb-audit-2026-12-18`, ruleset `realism_v1`, canonical `standard` opening,
365-day horizon. This is a persona record for static reasoning; **no dispatcher run was
performed**, so no seed-specific profitability or path-success claim is made.

## Evidence class per material claim

- source-verified: catalog identity/curve/grade/quality/storage/machine/registry/settlement
  mechanics above (read directly from current files).
- committed-artifact: `sugar_beet.json`, `grain-handling.json`, `equipment.json`,
  `markets.json` and `lat.md/` docs as dated design evidence; not treated as a runtime proof.
- historical: prior `SBt-01..05` IDs and the prompt's §95–105 "resolved" list; re-checked
  against source before carrying forward or closing.
- runtime-probed: none.

## Not done (explicitly)

- No `bun test`, `npm test`, check chain, CI, or harness invocation.
- No fixed-seed public-dispatcher probe (no operator authorization); runtime behavior was
  **not re-probed**. No live model/LLM API was invoked.
- No source, test, catalog, config or `lat.md/` file was modified; only report markdown in
  this folder was written.
- No subagents were spawned.

## Cross-check highlights

- `TOOL_REGISTRY` uniqueness is asserted at construction (`tools/registry.ts#908-917`);
  `providerVisibleTools` (#968) and `exportToolSchemas` (#1157) share the admission authority
  `isAgentAdmitted` (#962); `availableToolsForState` (#1054) applies phase/prereq/state gates;
  dispatcher `invokeTool` (`runner/dispatcher.ts#944`) applies call-id and idempotency keys and
  `validateToolArgs` (`runner/tool-validation.ts#252`).
- `sugarBeetQuality` is called by the field-status projection
  (`tools/registry/observability.ts#990-1004`) and the harvest overlay
  (`engine/crop-quality.ts#1001-1025`); both are state-derived, not caller labels.
- Crop-scoped harvest enforcement: `engine/scheduler/machine-capability.ts#961-979` requires
  the **bound** implement to cover `sugar_beet`, and catalog `beet_defoliator_lifter` has
  `crop_scope: ['sugar_beet']`; `tools/registry/machinery.ts#127` maps it to the crop.
- Night clocks: `engine/agronomy.ts#2196` calls `advanceStoredCropQuality` and #2203 calls
  `applyRootFrostExposure`; `engine/tick.ts#117`, `scheduler/index.ts#1578` and
  `state/invariants.ts#127` assert invariants.
- Grade/settlement: `GRADE_DISCOUNTS` (`engine/grade-discounts.ts#15-67`) gives US No.1 0,
  US No.2 0.02, sample 0.15; every sale caller routes through
  `engine/market-sale-paths.ts#settledLotPriceCents` (#476) and `elevator.ts#buildSettlementTicket`
  (#922). The 0.8 contract fallback lives at `timing-curves.ts#1111`.

## Result

- Overall **Partially functional**; technical support **Partially functional**; economic
  viability **not established**.
- 9 findings: 3 High, 2 Medium, 4 Low. Full list in `findings-and-fixes.md`.
- Verified resolved since prior audit: clamp window (now 20-day catalog-backed + 10–30 day
  enforced + sugar-beet-specific decay), 0.65 final-stand fraction now reaches yield, and the
  prompt §99–104 remediation items (water-stress diagnostics, caller-price fix, mulch bonus,
  `postharvestProduceGrade`, `rootHoldingWindowStatus`/`harvestQualityOverlay`).
- Caveat carried forward: clamp-hold-length is inert (`SB26-04`), the coop channel has no
  tonne-lot outlet (`SB26-01`), and above-1 value-factor wiring is missing (`SB26-02`).
