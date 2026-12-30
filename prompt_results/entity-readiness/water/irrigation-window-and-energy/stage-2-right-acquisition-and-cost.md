# Stage 2 — Right acquisition and cost

**Prompt scope.** Trace `buy_water_right` and `acquireWaterRight` (ids `WR-<fieldId>` / `WELL-<fieldId>`,
`expiresYearIndex = year + max(1, years)`), verify the handler-derived price
`annual_limit_ml×2,500×years + max_flow_lpm×100×years + acres×1,000`, and that the caller cannot forge a
larger limit or a longer term.

## Evidence matrix

| Element | Detail | Source symbol | Evidence |
|---|---|---|---|
| Tool / schema | `buy_water_right`, `phase: 'M/A/E'`, closed schema admitting `fieldId/field_id`, `sourceId/source_id/source`, `years`, `acres`, `allowCapacityRegression` | `tools/registry/water.ts#waterToolEntries` | source-verified |
| Handler | validates field, catalog source, `years` (`1..MAX_WATER_RIGHT_YEARS = 10`), cash; prices from catalog; posts ledger | `tools/registry/water.ts` | source-verified |
| Engine | `acquireWaterRight` replaces `WR-<fieldId>` + `WELL-<fieldId>`, carries `usedMl` clamped to new limit, sets `expiresYearIndex = year + max(1, years)`, `priorityYear = year` | `engine/water-rights.ts#acquireWaterRight` | source-verified |
| Price | `Math.round(source.annual_limit_ml*2500*years + source.max_flow_lpm*100*years + field.acres*1000)` — all terms handler-derived; `acres` argument is validated then ignored (price always uses `field.acres`) | `tools/registry/water.ts` | source-verified |
| Tariff persistence | `energyCostCentsPerKwh` from catalog row is stamped on the right | `tools/registry/water.ts`, `state/water-state.ts#WaterAllocationState` | source-verified |
| Scheduler/Night | none for purchase; the right is consumed later by `checkIrrigationFeasibility` / `applyIrrigateCompletion` | — | source-verified |
| Persisted / invariants | `water.rights[]`, `water.wells[]`; `assertWater` checks unique ids, source enum, non-negative used ≤ limit, valid expiry year, positive well capacity | `invariants-sensing-marketing-water.ts#assertWater` | source-verified |
| Observation | `get_water_status` returns `water`, per-right `remainingLitres`, per-source tariff and capacity; `get_field_status.fieldWaterBudget` shows `rightsMl/usedMl/remainingMl` | `tools/registry/water.ts`, `water-rights.ts#fieldWaterBudgetView` | source-verified |
| Ledger/NAV | debit `land`, credit `cash` at `costCents`; `scoring.ts#waterRightCapitalCents` values non-expired rights at `acres × 1,000¢` | `ledger.ts#postLedgerEntry`, `scoring.ts` | source-verified |

## Forge-resistance

- `annualLimitMl` and `maxFlowLpm` come only from the catalog source row; there is no caller argument for
  either.
- `years` is floored to an integer, clamped up to 1 and rejected above 10
  (`MAX_WATER_RIGHT_YEARS`) before any ledger post.
- `acres` cannot enlarge the price because the price and the permit both use `field.acres`; the value is
  echoed as `requestedAcres` and in `ignoredArgs` (WF-01).
- `energyCostCentsPerKwh` is read from the catalog on purchase; a caller override is echoed in
  `ignoredArgs` and never used.
- Cash is checked before the ledger is written (`INSUFFICIENT_FUNDS` → no state change).
- A source with zero drought availability is refused (`SOURCE_UNAVAILABLE_DROUGHT`) rather than writing
  a zero-capacity well (which `assertWater` would reject).

## Result

**Pass** on price derivation, expiry, once-per-call posting and forge-resistance. **Caveats:**
WF-01 (`acres` is a no-op argument) and IEW-09 (a lazily created default right can add unpurchased NAV
without going through this purchase path). No runtime probe was executed, so "posts once" is
source-verified only.
