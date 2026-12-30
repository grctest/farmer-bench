# Stage 2 — Right acquisition and cost

Scope: `buy_water_right` → `acquireWaterRight` ids, handler-derived price, one-shot
posting, caller cannot forge limit/term.

## Evidence matrix

| Check | Exact source | Evidence | Pass |
|---|---|---|---|
| Price formula handler-derived | `tools/registry/water.ts` lines 375-378: `source.annual_limit_ml*2_500*years + source.max_flow_lpm*100*years + field.acres*1_000` | source-verified | yes |
| `years` bounded | `MAX_WATER_RIGHT_YEARS = 10`; `yearsRaw = max(1, floor(years))`; rejected above 10 with `VALIDATION_ERROR` | source-verified | yes |
| Limit comes from catalog, not caller | `source.annualLimitMl` from `waterSourceById(catalog.water, sourceId)` | source-verified | yes |
| `acres` cannot inflate | validated `≤ field.acres`, echo in `ignoredArgs`, price uses `field.acres` | source-verified | yes |
| Caller tariff/tariff override blocked | `energyCostCentsPerKwh` ignored + echoed in `ignoredArgs`; tariff written from catalog | source-verified | yes |
| Expiry on acquisition | `water-rights.ts#acquireWaterRight` line 332 `yearIndex + max(1, years)` | source-verified | yes |
| Cash + ledger post once | `postLedgerEntry` debit `land`, credit `cash`; `finance.cashCents -= costCents` | source-verified | yes |
| Inventory post | none (not an inventory purchase) | source-verified | yes (n/a) |
| Drought source refused | `deliverableCapacityLpm <= 0` → `VALIDATION_ERROR` `SOURCE_UNAVAILABLE_DROUGHT` | source-verified | yes |
| Capacity regression guard | `parityWellCapacityLpm`; `allowCapacityRegression:false` refuses | source-verified | yes |
| Re-buy keeps annual use | `acquireWaterRight` `usedMl: min(priorRight?.usedMl ?? 0, source.annualLimitMl)` | source-verified | yes (WRA-02 closed) |

## Full trace

- **Exposed:** `buy_water_right`, order 104, domain `water`, phase `M/A/E`
  (`tools/registry/water.ts` line 325). `REQUIRED_TOOL_ARGS` requires field + source.
  Fallback schema narrows to described keys; `allowCapacityRegression` is in the
  fallback union (`input-schema-fallbacks.ts:1117`).
- **Reachable:** no prerequisite; phase `M/A/E`. Cash is the only gate
  (`INSUFFICIENT_FUNDS` with `enablingTool: borrow_operating_line`).
- **Executed:** validation (`UNKNOWN_FIELD`, `UNKNOWN_SOURCE`, `VALIDATION_ERROR`,
  `INSUFFICIENT_FUNDS`, `SOURCE_UNAVAILABLE_DROUGHT`) runs before any mutation; the
  refusal paths return the unchanged state plus a named code, and post no cash.
- **Effective:** `acquireWaterRight` writes the right + well; `rightWithTariff` stamps
  `energyCostCentsPerKwh` from `source.energy_cost_cents_per_kwh` so
  `applyIrrigateCompletion` reads the catalog tariff instead of the source-type literal.
  Re-buy replaces the right and stops using the old term/limit.
- **Observable/recoverable:** `costCents`, `annualLimitMl`, `capacityLpm`,
  `droughtSeverity`, `availabilityFactor`, `droughtAdjustedCapacityLpm`,
  `energyCostCentsPerKwh`, `ignoredArgs`. Missing: `expiresYearIndex` and `acres`
  (WRA-01).
- **Settled/durable:** `postLedgerEntry` writes one balanced entry at `state.clock`; the
  right survives the tick with its expiry; `scoring.ts#waterRightCapitalCents` includes
  its residual until expiry.
- **Repeatable/economical:** buying again is allowed (no idempotency key on cash), so a
  caller can pay twice for the same field — expected for a deliberate re-purchase, but
  there is no guard against an accidental duplicate purchase for the same source/year.
  Noted as an economic observation, not a classed finding.

## Findings touched

- WRA-01 (Low): response omits `expiresYearIndex` and right `acres`.
- WRA-06 (Low): re-buy resets `priorityYear`; `waterPriorityAdvisory` seniority restarts.
- WRA-04 (Medium): `expiresYearIndex` boundary grants an extra crop year.

## Outcome

Source-verified functional; price cannot be forged; one balanced posting per call.
Runtime not re-probed.
