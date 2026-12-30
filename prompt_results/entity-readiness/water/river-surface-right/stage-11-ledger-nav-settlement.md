# Stage 11 — Ledger, NAV and settlement

## Result

**Functional.** Each action posts a single balanced entry; a denied irrigation posts nothing; the
right carries residual NAV and drops out on expiry.

## Evidence matrix

| Check | Source symbol | Verdict | Evidence |
|---|---|---|---|
| Buy right | `tools/registry/water.ts#buy_water_right` → `engine/ledger.ts#postLedgerEntry` | pass | `land` debit / `cash` credit 282,000 ¢; `finance.cashCents` decremented once |
| Irrigation energy | `engine/water-rights.ts#applyIrrigateCompletion` | pass | `utilities` debit / `cash` credit `costCents`; `costCents <= 0` short-circuits before the ledger |
| Denied irrigation | `applyIrrigateCompletion` early returns | pass | burst-blocked, `NO_WATER_RIGHT`, `WATER_RIGHT_EXPIRED`, `appliedMm <= 1e-9` all return before any ledger write |
| Winterise | `registry-work-orders.ts#createWinteriseIrrigationWorkOrder` | pass | single `utilities`/`cash` 6,000 ¢ entry; idempotent via `ALREADY_WINTERISED` / `ALREADY_BOOKED` |
| Burst repair (Night) | `engine/agronomy-charges.ts#settleAgronomyCharges` | pass | `postOnceKeyedLedgerEntry` keyed `settlement:burst-irrigation-repair:<field>:<year>`; `repairs`/`cash` 65,000 ¢ |
| Burst repair (tool) | `repair_burst_pipe` | pass | reuses `burstCostPosted`; only charges when the Night did not |
| Frost arm | `engine/water-operations.ts#armFrostProtection` | pass | `crop_protection` debit / `cash` credit 18,000 ¢ once |
| Pivot service | `#servicePivot` | pass | 6,000 ¢; live via `inspect_pivot service:true` and `manage_water_ops action=pivot` |
| `manage_water_ops` | `tools/registry/water-operations.ts#waterOpsToolEntries` | pass | frost/trough/heater/pivot/outlet/block/unblock/status/winterise dispatch |
| NAV | `engine/scoring.ts#waterRightCapitalCents` | pass | `acres × 1,000 ¢` per active right (`expiresYearIndex >= yearIndex`); an expired right contributes 0 |
| NAV inclusion | `computeNav` | pass | `waterRights` sum in total NAV and in the forced-liquidation breakdown |
| Invariants | `engine/state/invariants-sensing-marketing-water.ts#assertWater` | pass | unique right ids, valid source type, non-negative finite acres/limit/used, `usedMl <= annualLimitMl + 1e-9`, year bounds; wells positive capacity, bounded condition/eff/energy; bounded events with safe-integer cents |
| Water seam invariants | `invariants-foundation.ts#assertWaterSeams` | pass | `allocationMl` non-negative, `curtailmentPct` in `0..100`, `meterReadingMl` non-negative |
| Water-ops invariants | `invariants-extra.ts#assertWaterOpsState` | pass | arm/trough record bounds |
| Year boundary | `ensureFieldWater` → `normalizeWater` | pass | `usedMl` reset once per crop year on the first lookup; expiry checked at each lookup |

## Settlement arithmetic

- Purchase: 282,000 ¢ (1-year, 40 ac).
- Season energy at 80 ML: 80 × 0.9 / 0.65 ≈ 110.8 kWh × 11 ¢ ≈ 1,219 ¢.
- Winterisation: 6,000 ¢. Burst (if skipped): 65,000 ¢.
- NAV residual: 40,000 ¢ → net NAV cost ~242,000 ¢ in year 0. Year 1 the right still contributes
  (RS-04) and then expires.

## Findings referenced

- RS-04 (High) — NAV/expiry window is two crop years for `years: 1`.
- RS-06 (Medium) — the observation `remainingMl`/`status` do not use `remainingMlForRight`.
