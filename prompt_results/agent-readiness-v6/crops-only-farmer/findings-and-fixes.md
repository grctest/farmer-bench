# Findings and fixes — crops-only farmer

Severity: Critical (core-loop blocker, state corruption, harness crash, money mint); High (advertised capability dead, materially misleading, economically exploitable, major compliance gap); Medium (partial mechanic, hidden state, material agent friction); Low (localized schema/document/helper drift).

Labels: **source-verified**, **committed-artifact**, **runtime-probed** (none), **historical** (prior audit only).

## CRO-01 — High — crops-only economics unproven

**Finding (source-verified + committed-artifact).** No fixed-seed crops-only margin is published. `README.md:3` and `docs/reference/scripted-year-baseline.json` cover a mixed crop-and-layer script unprofitable on seeds 1–3. No dispatcher probe was run.

**Fix.** Add a seed-1 crops-only driver with an asserted positive NAV delta and terminal-state check.

**Regression scenarios.** Positive: rotation ends day 365 with balanced ledger and positive NAV. Negative: undelivered seed → no stand, no charge.

## CRO-02 — Medium — `scheduleHaulBooking` is an internal helper presented as a capability

**Finding (source-verified).** `src/farmbench/tools/registry/logistics.ts#scheduleHaulBooking` (`:598`) has no tool registration; the only public path is `sell_spot` with `scheduleHaul:true` (`tools/registry/markets-tool-sell-spot.ts:71,305`). The prompt explicitly flags this helper-vs-tool distinction, but the schema description does not explain it.

**Fix.** Document `scheduleHaul`/`deliverySlot` in the `sell_spot` schema description and add `receivableDueDay` to sale results.

**Regression scenarios.** Positive: `sell_spot scheduleHaul:true` books and settles once. Negative: a direct `scheduleHaulBooking` call is not discoverable as a tool.

## CRO-03 — Medium — zone behaviour unavailable on standard ruleset

**Finding (source-verified).** Per-zone VRI/coverage work orders require `--ruleset realism_v1`; `engine/run-config.ts#isCanonicalStandardConfig` (`:322`) keeps standard runs bit-identical (README:13–14). A strictly crops-only agent on the default ruleset cannot use zone slicing and sees no tool-level signal; no `zoneCapable` field was found in field status.

**Fix.** Publish `ruleset` and `zoneCapable` in `get_field_status` and name the enabling run flag in zone-related rejections.

**Regression scenarios.** Positive: a `realism_v1` field exposes zones; a standard field does not. Negative: a zone request under `standard` returns a specific code rather than a silent no-op.

## CRO-05 — Low — soil-test latency not published as a deadline

**Finding (source-verified).** `soil_test` results arrive after 1–3 business days (`lat.md/crop-operations.md`), but `get_field_status` does not expose a `resultDueDay`, so the recommendation cannot be scheduled through observation.

**Fix.** Add `resultDueDay` to soil-test rows and a named deadline in observation.

**Regression scenarios.** Positive: after `soil_test`, observation shows the due day. Negative: before the due day, lime recommendation is unavailable.

## Verified working (no finding; source-verified)
- Work-order create/advance/complete/coverage helpers exported and used (`scheduler/work-orders.ts:479,933,1201,1086`).
- `runScheduler` canonical tick with real qualification/capacity gates and one machine-capability verdict (`scheduler/index.ts`).
- `maybeActivateCropWorkOrder` binds or queues; seed charge waits for a bound order (re-confirmed fixed).
- Engine-owned harvest grading/moisture/drying/storage with integer lots (`harvest.ts:547`, `drying.ts:132`, `storage-logistics.ts:371`).
- `cropSaleRedirectFor` guides crop products out of `sell_product` (`market-sale-redirect.ts`).
- All sale outlets use `settledLotPriceCents` and ignore caller prices (`market-sale-paths.ts:205`).

## Now-fixed / resolved since prior audit
**CRO-04 resolved:** opportunity slice no longer caps at four without rotation. `engine/profit-opportunities.ts#visibleProfitOpportunities` (`:771–806`) sorts all relevant opportunities by relevance and validates tool references; `engine/observe.ts#selectObservedOpportunities` (`:618–635`) slices to eight with one slot reserved for persona-critical sell-side levers (`PERSONA_CRITICAL_OPPORTUNITY_IDS`, `:71–84`). Also re-confirmed fixed: a proposed order no longer consumes seed before binding.

## Evidence limits
All findings source-verified; runtime not re-probed. No `bun test`, full check chain or live model run. Persona profitability not established.
