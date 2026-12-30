# Stage 11 — Ledger, NAV and settlement

Scope: `advanceWaterOpsNight`, `applyIrrigateCompletion`, `irrigate_field`,
`winterise_irrigation`, `manage_water_ops` and power/fuel posting must charge integer
litres and cents once; a denied irrigation posts no cash; the right contributes to NAV.

## Evidence matrix

| Check | Exact source | Evidence | Pass |
|---|---|---|---|
| Irrigation energy posts once | `applyIrrigateCompletion` `postLedgerEntry` debit `utilities`, credit `cash`; `finance.cashCents -= costCents` | source-verified | yes |
| Denied irrigation posts no cash | every `checkIrrigationFeasibility` refusal returns before mutation; `applyIrrigateCompletion` returns early on burst/no-right with only a notice | source-verified | yes |
| `appliedMm <= 0` posts no cash | early `return withCapacityNotice(flagAllocation(state))` before energy | source-verified | yes |
| Litre accounting integer-safe | `volumeMl` not rounded, `costCents` via `Math.round` + safe-integer guard in `irrigationEnergyCostCents` | source-verified | yes |
| Winterisation posts once | `createWinteriseIrrigationWorkOrder` posts 6,000c `utilities`/`cash`; refuses repeats (`ALREADY_WINTERISED`/`ALREADY_BOOKED`) | source-verified | yes |
| Burst repair posts once | `settleAgronomyCharges` `postOnceKeyedLedgerEntry` key `burstIrrigationRepairOnceKey`; tool honours `burstCostPosted` | source-verified | yes |
| Frost protection posts once | `armFrostProtection` `pay(..., FROST_PROTECTION_COST_CENTS, ..., 'crop_protection')`; `advanceWaterOpsNight` only resolves | source-verified | yes |
| Pivot service posts once | `servicePivot` `pay(..., PIVOT_SERVICE_COST_CENTS)` | source-verified | yes |
| Right contributes to NAV | `scoring.ts#waterRightCapitalCents`: `acres × WATER_RIGHT_RESIDUAL_CENTS_PER_ACRE`, 0 when expired (`expiresYearIndex < yearIndex`) | source-verified | yes |
| `advanceWaterOpsNight` charges nothing | resolves frost arms only | source-verified | yes |
| `manage_water_ops` reads/outlet | `status` read-only, `block/unblock/outlet` no cash, `frost`/`pivot`/`winterise` priced via their owners | source-verified | yes |
| Ledger balances | every `postLedgerEntry` pair debits one account and credits `cash` with equal amount | source-verified | yes |

## Full trace

- **Exposed:** `irrigate_field`, `winterise_irrigation`, `manage_water_ops`,
  `repair_burst_pipe`, `get_winterisation_status` (see stage 7 map).
- **Reachable:** orders must be runnable before booking
  (`maybeActivateCropWorkOrder(..., { requireRunnable: true })`) so an irrigation order is
  never a charged `proposed` no-op.
- **Executed:** at completion `crop-completion.ts` dispatches `irrigate_field` →
  `applyIrrigateCompletion`, `winterise_irrigation` → `applyWinteriseCompletion` (which
  stamps only — the fee is posted by the booking path).
- **Effective:** `utilities`, `repairs`, `crop_protection` accounts and `cash` move in
  whole cents; `irrigationEvents` record per-pass litres/kWh/cents; `rights[].usedMl`
  increments by `volumeMl`.
- **Observable/recoverable:** `IRRIGATION_CAPACITY_CLAMPED` reports requested vs
  deliverable; `IRRIGATION_OVERAPPLICATION` reports waste; ledger memo strings name the
  order; `INSUFFICIENT_FUNDS` carries `enablingTool: borrow_operating_line`.
- **Settled/durable:** events bounded to 400; NAV includes water rights until expiry;
  year boundary resets `usedMl` in `normalizeWater`.
- **Repeatable/economical:** second same-day pass is clamped by
  `pumpedTodayLitres`; repair-after-night is free; second winterise is refused.

## Observation

`buy_water_right` debits `land` (capitalised) and credits `cash`, which is a
capital-account treatment distinct from the expensed `utilities` irrigation costs; both
are balanced. Ledger postings use `state.clock` (no backdating).

## Outcome

Posting is once-per-event and whole-cent; denials post no cash; NAV includes the right.
Source-verified; runtime not re-probed.
