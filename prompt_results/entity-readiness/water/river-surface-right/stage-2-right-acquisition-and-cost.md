# Stage 2 — Right acquisition and cost (`buy_water_right` / `acquireWaterRight`)

Verdict: **Fully functional** for the purchase mechanics; **Partially functional** for the entity loop because a free implicit right bypasses the purchase (RS-02). **source-verified**.

## Persona

Seed `7`, ruleset `standard`, 40-acre pivot farm, 365-day horizon. Runtime not re-probed.

## Evidence matrix

| Claim | Source symbol | Class | Verdict |
|---|---|---|---|
| IDs `WR-<fieldId>` / `WELL-<fieldId>` | `water-rights.ts#permitId:174-177`, `#wellId:179-182` | source-verified | pass |
| expiry `year + max(1, years)` | `water-rights.ts#acquireWaterRight:332` | source-verified | pass |
| price `limit×2,500×years + flow×100×years + acres×1,000`, handler-derived | `tools/registry/water.ts:368-372` | source-verified | pass |
| caller cannot forge limit/term/acres | `water.ts:326-360` (id lookup, clamped years, `field.acres` used) | source-verified | pass |
| used ML preserved on re-buy | `water-rights.ts:330` | source-verified | pass (WATER-B resolved) |
| cash + right/well post once | `water.ts:443-480` | source-verified | pass |
| drought-unavailable source refused | `water.ts:394-424` | source-verified | pass |
| free implicit right bypass | `water-rights.ts#ensureFieldWater:275-278` | source-verified | **RS-02 open** |

## Complete trace

- **Exposed.** `buy_water_right` — order 104, domain `water`, action `buy_water_right`, phase `M/A/E`, no availability predicate (`tools/registry/water.ts:315-323`). Generated provider schema includes required alternatives `[fieldId|field_id]` and `[sourceId|source_id|source]` (`tools/registry.ts#REQUIRED_TOOL_ARGS:558-561`) plus handler aliases (`input-schema-fallbacks.json#buy_water_right`). Handler arguments: `fieldId`/`field_id`, `sourceId`/`source_id`/`source`, optional `acres` (validated but **ignored** for price — `field.acres` is used), optional `years` (clamped ≥1, ≤`MAX_WATER_RIGHT_YEARS=10`, `water.ts:48`).
- **Reachable.** No domain/cert gate; `M/A/E` phases. Cash gate returns `INSUFFICIENT_FUNDS` with `enablingTool: borrow_operating_line` (`:383-393`). Source lookup is catalog-driven (`waterSourceById`); unknown id → `UNKNOWN_SOURCE`. Capacity regression is opt-in via `allowCapacityRegression` and otherwise only warned (`:426-512`).
- **Executed.** Handler computes cost from catalog numbers (`:368-372`), derives `reliableFlowLpm = round(420×0.75)=315` and `deliverableCapacityLpm = waterSourceDailyCapacityLpm(...)` (`:399-409`), refuses if deliverable ≤0, then calls `acquireWaterRight(..., capacityLpm)` (`:443-451`). It stamps the catalog tariff on the persisted right (`:452-460`) and posts a single ledger pair `land debit / cash credit` (`:462-470`), decrementing `finance.cashCents` once (`:477-479`).
- **Effective.** `acquireWaterRight` writes one right `WR-<fieldId>` with `sourceType: 'surface'`, `annualLimitMl: 80`, `acres: field.acres`, `usedMl: min(prior, 80)`, `priorityYear: yearIndex`, `expiresYearIndex: year + max(1, years)` and one well `WELL-<fieldId>` with `capacityLpm: 315`, `pumpEfficiency: 0.65`, `energyKwhPerMl: 0.9`, `condition: 100` (`water-rights.ts:325-356`). No caller value can set the limit or term; the only caller economics are `years` (bounded) and the ignored `acres`/`energyCostCentsPerKwh`.
- **Observable and recoverable.** Result data publishes `rightId`, `wellId`, `costCents`, `annualLimitMl`, `capacityLpm`, `parityBasisLpm`, `droughtSeverity`, `availabilityFactor`, `droughtAdjustedCapacityLpm`, `energyCostCentsPerKwh` and `ignoredArgs`/`warnings` (`:482-513`). Denials are non-destructive.
- **Settled and durable.** Ledger/cash posted once; daily summary and full `assertStateInvariants` run after each tick (`tick.ts:105-118`). `assertWater` checks one right per `WR-<fieldId>` id, positive well capacity, `usedMl ≤ annualLimitMl`, safe-integer event cost (`invariants-sensing-marketing-water.ts:359-428`).
- **Repeatable and economical.** A second season reuses the persisted right; expiry is enforced by `ensureFieldWater` returning `undefined` when `expiresYearIndex < yearIndex` (`water-rights.ts:279-284`) and by NAV zeroing the bucket (`scoring.ts:390-402`). Re-buy preserves `usedMl` within a year. Economics caveat: purchase 282,000¢ vs NAV residual 40,000¢ with no resale path — **RS-04**.

## Exact source symbols

`tools/registry/water.ts#waterToolEntries` (buy branch `:315-517`) · `tools/registry.ts#REQUIRED_TOOL_ARGS.buy_water_right` · `engine/water-rights.ts#acquireWaterRight/#permitId/#wellId/#ensureFieldWater/#defaultRight/#defaultWell`.

## Gaps

RS-02 (free implicit right), RS-04 (NAV/payback). See `findings-and-fixes.md`.
