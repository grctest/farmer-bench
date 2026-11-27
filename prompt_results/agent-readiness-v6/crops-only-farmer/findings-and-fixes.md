# Findings and fixes — crops-only farmer

Severity: Critical (core-loop blocker, state corruption, harness crash, money mint); High (advertised capability dead, materially misleading, economically exploitable, major compliance gap); Medium (partial mechanic, hidden state, material agent friction); Low (localized schema/document/helper drift).

## CRO-01 — High — crops-only economics unproven

**Finding (source-verified + committed-artifact).** No fixed-seed crops-only margin is published. `README.md:3–5` and `docs/reference/scripted-year-baseline.json` cover a mixed crop-and-layer script unprofitable on seed 1. No dispatcher probe was run in this audit.

**Fix.** Add a seed-1 crops-only driver with an asserted positive NAV delta and terminal-state check.

**Regression scenarios.** Positive: rotation ends day 365 with balanced ledger and positive NAV. Negative: undelivered seed → no stand, no charge.

## CRO-02 — Medium — `scheduleHaulBooking` is an internal helper presented as a capability

**Finding (source-verified).** `src/farmbench/tools/registry/logistics.ts#scheduleHaulBooking` (line 598) has no tool registration; the only public path is `sell_spot` with `scheduleHaul:true`. The prompt explicitly flags this helper-vs-tool distinction.

**Fix.** Document `scheduleHaul`/`deliverySlot` in the `sell_spot` schema description and add `receivableDueDay` to sale results.

**Regression scenarios.** Positive: `sell_spot scheduleHaul:true` books and settles once. Negative: a direct `scheduleHaulBooking` call is not discoverable as a tool.

## CRO-03 — Medium — zone behavior unavailable on standard ruleset

**Finding (source-verified).** Per-zone VRI/coverage work orders require `--ruleset realism_v1`; `engine/run-config.ts#isCanonicalStandardConfig` (line 318) keeps standard runs bit-identical. A strictly crops-only agent on the default ruleset cannot use zone slicing.

**Fix.** Publish `ruleset` and `zoneCapable` in `get_field_status` and name the enabling run flag in zone-related rejections.

**Regression scenarios.** Positive: a `realism_v1` field exposes zones; standard field does not. Negative: a zone request under `standard` returns a specific code rather than a silent no-op.

## CRO-04 — Medium — opportunity slice does not rotate

**Finding (source-verified, corroborated by `lat.md/agent-readiness.md`).** `engine/profit-opportunities.ts#visibleProfitOpportunities` (line 771) caps output at four and does not rotate to newly active domains, so a later marketing or harvest opportunity can be hidden all season.

**Fix.** Rotate the four-item window by day and active domain.

**Regression scenarios.** Positive: a day-200 observation surfaces a harvest opportunity. Negative: an empty farm returns no opportunities.

## CRO-05 — Low — soil-test latency not published as a deadline

**Finding (source-verified).** `soil_test` results arrive after 1–3 business days (`lat.md/crop-operations.md`) but `get_field_status` does not expose a `resultDueDay`.

**Fix.** Add `resultDueDay` to soil-test rows and a named deadline in observation.

**Regression scenarios.** Positive: after `soil_test`, observation shows the due day. Negative: before the due day, lime recommendation is unavailable.

## Verified working (no finding)

- Work-order create/advance/complete/coverage helpers are exported and used (`scheduler/work-orders.ts:479,933,1201,1086`).
- `runScheduler` is a canonical tick system with real qualification and capacity gates (`scheduler/index.ts:599,1844`).
- `maybeActivateCropWorkOrder` binds or queues; seed charge waits for a bound order (`registry-work-orders.ts:2066`, `registry-work-order-planting.ts:89–96`).
- Engine-owned harvest grading/moisture/drying/storage with integer lots (`harvest.ts:547`, `drying.ts:132`, `storage-logistics.ts:371`).
- `cropSaleRedirectFor` guides crop products out of `sell_product` (`market-sale-redirect.ts:22`).
- All sale outlets use `settledLotPriceCents` and ignore caller prices (`market-sale-paths.ts:205`).

## Evidence limits

All findings source-verified; runtime not re-probed. No `bun test`, full check chain or live model run. Persona profitability not established. The stale "proposed order consumes seed" claim in `lat.md/agent-readiness.md` was checked against current source and found fixed; it is not reported as a finding.
