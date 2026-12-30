# Stage 2 — Right acquisition and cost

## Scope

Trace `buy_water_right` → `acquireWaterRight`: ids `WR-<fieldId>` / `WELL-<fieldId>`, expiry `yearIndex + max(1, years)`, the handler-derived price `annual_limit_ml×2,500×years + max_flow_lpm×100×years + acres×1,000`, single posting of cash and the right, and that a caller cannot forge a larger limit or a longer term.

## Trace matrix

| Gate item | Evidence | Class |
|---|---|---|
| Tool definition | `src/farmbench/tools/registry/water.ts#waterToolEntries` order 104, `name: buy_water_right`, domain `water`, action `buy_water_right`, phase `M/A/E` | source-verified |
| Provider schema | generated `inputSchema` via `src/farmbench/tools/registry.ts#fallbackInputSchema` + `#withRequiredArgs`; `REQUIRED_TOOL_ARGS.buy_water_right = [['fieldId','field_id'],['sourceId','source_id','source']]` (`registry.ts:573`) so an empty call is `VALIDATION_ERROR` with a named path | source-verified |
| Arg normalization | `src/farmbench/tools/registry-types.ts#normalizeToolArgKeys` mirrors snake_case aliases before the handler; handler reads `fieldId|field_id`, `sourceId|source_id|source` via `stringArgAny` | source-verified |
| Availability | no `available` predicate and no `prerequisite`; admitted by `availableToolsForState` in M/A/E | source-verified |
| Source validation | `waterSourceById(context.catalog.water, sourceId)`; unknown → `UNKNOWN_SOURCE`. Field unknown → `UNKNOWN_FIELD` | source-verified |
| Term bound | `yearsRaw = Math.max(1, Math.floor(numberArg(input,'years',1)))`; `!Number.isFinite(yearsRaw) || yearsRaw > MAX_WATER_RIGHT_YEARS (10)` → `VALIDATION_ERROR`. Fractional/oversized terms refused | source-verified |
| Price derivation | `costCents = round(source.annual_limit_ml*2_500*years + source.max_flow_lpm*100*years + field.acres*1_000)` — handler-derived from the catalog row and persisted `field.acres`; caller `acres` is **not** used and is echoed in `ignoredArgs` / `requestedAcres` | source-verified |
| Price for domestic_well (40 ac) | 25×2,500 + 150×100 + 40×1,000 = **117,500¢ for 1 year**; 10-year term = **815,000¢** | source-verified |
| Funds gate | `state.finance.cashCents < costCents` → `INSUFFICIENT_FUNDS` with `enablingTool: borrow_operating_line`; state unchanged (no ledger entry posted) | source-verified |
| Drought gate | `waterSourceDailyCapacityLpm(source, severity) <= 0` → `VALIDATION_ERROR` + `rejectionCode: SOURCE_UNAVAILABLE_DROUGHT`; refusal carries severity/availability and suggests waiting or another source | source-verified |
| Capacity choice | `capacityLpm = Math.round(waterSourceReliableFlowLpm(source, reliability_pct/100))` = 138 for `domestic_well`; passed to `acquireWaterRight` | source-verified |
| Right/well write | `src/farmbench/engine/water-rights.ts#acquireWaterRight`: right id `permitId(field.id)` = `WR-<fieldId>`; `sourceType` from the catalog row; `annualLimitMl` from the catalog row (25); `priorityYear = yearIndex`; `expiresYearIndex = yearIndex + Math.max(1, years)`; `usedMl` carried from the prior right clamped to the new limit; well id `WELL-<fieldId>`, `waterRightId` = the right id, `capacityLpm`, `pumpEfficiency 0.65`, `energyKwhPerMl 1.8`, `condition 100` | source-verified |
| Tariff persistence | the tool attaches `energyCostCentsPerKwh: 12` from the catalog row onto the persisted right; settlement reads it first | source-verified |
| Posting | one `postLedgerEntry` (debit `land`, credit `cash`) for `costCents`; `finance.cashCents` decremented exactly once. There is no inventory leg — a water right is not inventory | source-verified |
| Forging resistance | annual limit, tariff and max flow all come from the catalog row; `years` is clamped to 10 and floored to 1; `acres` is ignored for pricing; `energyCostCentsPerKwh` override key is echoed in `ignoredArgs` and never applied | source-verified |
| Capacity regression guard | `capacityRegression = capacityLpm < parityWellCapacityLpm(...)`; refused **only** when the caller passes `allowCapacityRegression: false`; otherwise allowed with a `warnings` entry | source-verified |
| Invariants | `src/farmbench/engine/state/invariants-sensing-marketing-water.ts#assertWater` enforces unique right/well ids, `usedMl ≤ annualLimitMl`, `capacityLpm > 0`, valid year fields | source-verified |
| Observation | `get_water_status` returns the persisted right with `expiresYearIndex`, `remainingLitres`; `fieldDecisionProjection.waterService` publishes `annualLimitMl`, `usedMl`, `remainingMl`, `expiresYearIndex`, `tariffCentsPerUnit` | source-verified |

## Gate verdicts

- **Exposed** — pass. Exactly one registration, complete generated schema with required alternatives.
- **Reachable** — pass. `waterSourceById(context.catalog.water, 'domestic_well')` resolves with the catalog attached to the invocation context.
- **Executed** — pass — the handler mutates `water.rights[]`, `water.wells[]`, `ledger` and `finance.cashCents` synchronously; the right replaces the same `WR-<fieldId>` id so re-buying cannot create a shadow duplicate.
- **Effective** — pass for unit volume and energy tariff. **Caveat DW-01/DW-02** below: the same 25 ML/yr allocation can be obtained for free on a `home_yard` field, and a lower-flow replacement is allowed by default.
- **Observable and recoverable** — pass. The purchase returns right id, well id, cost, limit, capacity, reliable flow, drought factors and any regression warning; `insufficient_funds` names the next tool.
- **Settled and durable** — pass. One balanced ledger entry and one cash decrement; the right persists with its expiry into the next tick/year (`assertWater` re-validates it each tick).

## Findings

- **DW-01 (High)** — a free implicit well from `ensureFieldWater` grants the same 25 ML/yr on `home_yard` without paying 117,500¢ (see Stage 3/12).
- **DW-02 (Medium)** — capacity downgrade is allowed by default: the regression guard only blocks when `allowCapacityRegression === false` is explicitly supplied, and even a `capacityRegression` warning is suppressed when the caller passes `true` (which is the only way the branch fires). A player can replace a 315 LPM surface right with a 138 LPM domestic well without opting in.
- **DW-03 (High)** — another writer of `water.lastIrrigationYearIndex` (labour `water_round` chore) defeats the annual reset (see Stage 12).
