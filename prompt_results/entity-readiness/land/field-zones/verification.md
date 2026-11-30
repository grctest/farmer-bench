# Verification — Field zones

## Method

Source-first re-run against current `src/` and `lat.md/`, as required by the prompt. Design docs were read first; findings were re-derived from `TOOL_REGISTRY` → `providerVisibleTools`/`exportToolSchemas` → `availableToolsForState` → `validateToolArgs`/`normalizeToolArgKeys` → `invokeTool` → handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants. Every named helper was checked for a live caller. Prior audit packs were used only to preserve finding IDs and suggest probes. No semantic-search API key was required; direct reads and `lat locate` were used.

## Persona and evidence record

- **Fixed seed:** 1 (published regression seed; not re-probed this run)
- **Ruleset:** realism_v1 (--cellM 5), with standard used only as the bit-identical control
- **Opening scenario:** catalog opening state, yearIndex 0, day 1 (engine/clock.ts:77)
- **Horizon:** 365 days / 1 season; second season considered by source traversal only
- **Runtime:** NOT re-probed (no bun test, no check chain, no live provider, no dispatcher probe without operator authorization)
- **Evidence classes:** source-verified — direct read of current src/ on this re-run; committed-artifact — dated evidence, not proof of today behavior; runtime-probed — a dispatcher run was executed; historical — prior audit claim, re-derived here.

## Stage verdicts

- `identity-catalog-and-zone-creation` — Identity, catalog and zone creation: Fully functional
- `zone-commit-and-rollback` — Zone commit and rollback: Fully functional
- `lease-terms-and-renewal` — Lease terms and renewal: Fully functional
- `soil-state-and-quality` — Soil state and quality: Fully functional
- `field-condition-and-trafficability` — Field condition and trafficability: Fully functional
- `crop-history-and-rotation-memory` — Crop history and rotation memory: Partially functional
- `spatial-zones-and-per-zone-truth` — Spatial zones and per-zone truth: Fully functional
- `drainage-and-water-interaction` — Drainage and water interaction: Fully functional
- `zone-work-order-slicing` — Zone work-order slicing: Partially functional
- `observation-and-alerts` — Observation and alerts: Fully functional
- `zonal-settlement-and-nav` — Zonal settlement and NAV: Fully functional
- `profit-invariants-and-repeatability` — Profit, invariants and repeatability: Partially functional

## Checks performed

- Catalog row and field symbols: direct file reads (parcels.json, LandParcelState, FieldState, scoring.ts, lease-engine.ts, parcel-transfers.ts).
- Every helper named in the prompt was searched for a production caller; dead/advisory claims were re-graded against current source.
- Now-fixed items were promoted out of the open findings list; only gaps that still reproduce remain.
- Evidence labels are attached to every material claim; no runtime success is asserted.

## Checks not performed

- No `bun test`, full `check` chain, live model provider or fixed-seed public-dispatcher probe was executed. Runtime behavior is therefore marked **not re-probed**; a committed reference artifact is dated evidence only.

## Deliverable scope

Only this `prompt_results/entity-readiness/...` folder was rewritten. Source, tests, configuration, `lat.md/`, prompts and golden/reference artifacts were left untouched.

## Renewal verification

Renewal date 2026-11-30. Verified by direct `grep`/read of current `src/farmbench/**` for the exact symbols cited in the prompt "Current implementation notes (post-remediation)" and in the stage renewal paragraphs; the `lat.md/` implementation map was used only for orientation. No live model provider, dispatcher probe, `bun test`, check chain or full test suite was run, so nothing here is runtime-probed. Prior artifacts remain labelled committed-artifact/historical.

Exact source reads used (direct `src/farmbench/**` reads, this renewal): `catalog/data/parcels.json`, `tools/registry/land-auctions.ts#get_land_auctions`, `scoring.ts#computeNav`, `tools/registry/leases.ts#buy_land / #sell_land`, `parcel-transfers.ts#revaluedLandQuoteCents / #parcelMinimumDownPaymentCents`, `soil.ts#slopePctForField / #coverFractionForField / #runoffForField / #nitrateLeachingKgHa`, `water-rights.ts#withFieldSetbacks`, `field-history.ts#zonedRotationPenaltyFactor`, `crop-zones.ts#harvestZone (zoneHistoryContributions not consumed)`, `crop-zones.ts#zoneStandPlanterParity / #harvestZone`, `realism/zone-nav.ts#zoneCropValues`, `water-rights.ts#parcelSupportsIrrigation / #fieldSetbackDistancesFromFeatures`, `tools/registry/observability.ts#get_field_status (soilClass/parcelFeatures)`, `observe-views.ts#zoneBriefingAlerts`.
