# Stage 2 — Right acquisition and cost

Verdict: **Fully functional (with one Low no-op argument)** [source-verified]. `buy_water_right` is handler-derived, posts once, cannot be forged to a larger limit or longer term, and expires on the published year rule. WF-01 (`acres` no-op) remains Low.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass | `buy_water_right` registered once at `tools/registry/water.ts:318`; required alternatives at `tools/registry.ts:558-561`; `test_well` at `water.ts:521`. |
| Reachable | Pass | Phase `M/A/E`; `INSUFFICIENT_FUNDS` names `borrow_operating_line`; drought-unavailable source returns `SOURCE_UNAVAILABLE_DROUGHT`. |
| Executed | Pass | Handler → `acquireWaterRight` → balanced ledger posting; dispatcher validates/normalizes (`dispatcher.ts:1361-1362`). |
| Effective | Pass | Right and well persisted; price is handler-derived; `expiresYearIndex = yearIndex + max(1, years)`; `usedMl` carries over clamped to the new cap. |
| Observable/recoverable | Pass | `get_water_status` publishes rights, remaining litres, tariff, reliability; unknown source/field codes are specific. |
| Settled/durable | Pass | One `land`/`cash` posting; cash from `accountBalanceCents(ledger,'cash')`; invariants check ids/expiry/usedMl/capacity. |
| Repeatable/economical | Pass (static) | Re-buy replaces the same `WR-<fieldId>`/`WELL-<fieldId>` id and preserves clamped usage; no price authority is caller-settable. |

## Complete trace

- **Public tool/action & schema**: `buy_water_right` (order 104, domain `water`, action `buy_water_right`, phase `M/A/E`), keys `fieldId/field_id`, `sourceId/source_id/source`, `years`, `acres`, `allowCapacityRegression`; required alternatives `[fieldId|field_id]` and `[sourceId|source_id|source]`.
- **Registration/availability predicate**: `tools/registry/water.ts:113` (`waterToolEntries`), `tools/registry.ts:558-562` (required args), `availableToolsForState` phase filter (`registry.ts:1054`).
- **Handler**: `tools/registry/water.ts:324-515` — resolves catalog source (`waterSourceById`), validates field/acres/years (`MAX_WATER_RIGHT_YEARS = 10`), computes `costCents = source.annual_limit_ml * 2_500 * years + source.max_flow_lpm * 100 * years + field.acres * 1_000` (`:368-372`), checks cash, drought availability and capacity regression, calls `acquireWaterRight(...)`, stamps catalog tariff `energyCostCentsPerKwh` on the right, posts ledger, returns ids/price/capacity/ignoredArgs.
- **Engine mutation**: `water-rights.ts#acquireWaterRight` (`:302-357`) writes `right.id = WR-<fieldId>`, `well.id = WELL-<fieldId>`, `acres = field.acres`, `annualLimitMl = source.annualLimitMl`, `usedMl = min(prior, limit)`, `priorityYear = yearIndex`, `expiresYearIndex = yearIndex + max(1, years)`, `capacityLpm = capacityLpm ?? source.maxFlowLpm`. `permitId`/`wellId` at `:174-182`.
- **Scheduler/Night caller**: not a work-order path; direct tool call. `normalizeWater` (`:196`) resets `usedMl` once per crop year at first use.
- **Persisted state/invariants**: `water.rights[]`, `water.wells[]`; `state/invariants-sensing-marketing-water.ts:359-407` rejects duplicate ids, non-positive capacity, `usedMl > annualLimitMl`, invalid `expiresYearIndex`.
- **Observation/alert**: `get_water_status` (`water.ts:117-314`) publishes `rights[].remainingLitres`, `requiredMl`, `sources[].availabilityFactor`, `recommendedSourceId`, and a `recommendationBlocked` with `enablingTool: buy_water_right` when nothing qualifies.
- **Ledger/NAV settlement**: one balanced posting `land` debit / `cash` credit (`:462-470`); cash debited once (`:478`). NAV prices held rights via `scoring.ts#waterRightCapitalCents` (`:390-403`) at `WATER_RIGHT_RESIDUAL_CENTS_PER_ACRE = 1,000`, zero for expired rights.
- **Exact symbols**: `water.ts#buy_water_right`, `#MAX_WATER_RIGHT_YEARS`, `#parityWellCapacityLpm`; `water-rights.ts#acquireWaterRight`, `#permitId`, `#wellId`, `#normalizeWater`, `#WATER_OUTLET_OVERRIDE_KEYS`/`#ignoredWaterOutletArgs`.
- **Evidence class**: source-verified.

## Notes

- A caller-supplied `annual_limit_ml`, `max_flow_lpm` or `years > 10` cannot reach the write: the source row comes from the catalog and years are floored/capped. Caller `energyCostCentsPerKwh` is echoed in `ignoredArgs` (`:363-366`).
- **WF-01 (Low)**: `acres` is validated (`:339-346`) and echoed but the price and right both use `field.acres`. Fix/regressions in `findings-and-fixes.md`.
- The catalog ships no `reclaimed` source, so the 10% reclaimed cut is unreachable in a shipped run (Low note).
