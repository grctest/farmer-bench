# Gate 2 - Immediate and stateful

Prompt `03-dairy-cow-and-milk` | Evidence: **source-verified**; no runtime probe.

The first material effect of each dairy trigger is a persisted mutation on the herd or lot, not a
notice or projection.

## Trace tuple

- **Public tool/action and schema**: `manage_livestock action=collect|milk_screen|dry_off|treat|set_milking`,
  `manage_dairy action=treat_mastitis|service_cooler|cool_tank|clean_spill|repair_fire|bind_tank`,
  `run_herd_diagnostic kind=scc`, `sell_product product=milk`.
- **Registration/availability predicate**: livestock mutations require `state.livestock.length > 0`;
  `manage_dairy` requires a `dairy_cow` herd.
- **Handler**: `collectLivestock`, `milkScreenLivestock`, `dryOffLivestock`, `treatLivestock`,
  `setMilkingLivestock`, the inline `manage_dairy` handler, `runHealthDiagnostic`,
  `sellLivestockProduct`.
- **Engine mutation**: `advanceHerdForTick` (Night and every phase for tank).
- **Scheduler/Night caller**: `createLivestockSystem` in the live tick.
- **Persisted state**: `HerdState` dairy fields listed in gate 1 plus milk lot quality fields.
- **Observation/alert**: warm-tank alert, dump notice, `parlourCrew`, `milkHold`, dry-off alert.
- **Recovery action**: milking, treatment, screen, cooler service, CIP, dry-off, cull.
- **Buyer/disposal gate**: `livestockSaleGate`, `milkOutletBlock`, `lotConsumptionBlock`.
- **Ledger/NAV settlement**: collection inventory/income; treatment and cooler cash; Night dump loss.
- **Exact source symbol**: see each row.
- **Evidence class**: source-verified.

## First persisted mutation per trigger

| Trigger | First persisted mutation | Exact source symbol | Immediate ledger/NAV effect |
|---|---|---|---|
| Skip a milking session | `missedMilkings` capped at `3`; same Night's milk increment multiplied by `0.85^missed` | `livestock-tick.ts#advanceHerdForTick`; `livestock-tick-helpers.ts#productUnitsPerHead`; `dairy-operations.ts#missedMilkingFactor` | Lower `productUnits` accrual, so less collectable inventory |
| Skip udder hygiene / SCC test | Seeded mastitis draw `0.004` (2x) or `0.008` (3x) times bedding pressure; `mastitis += 1`; `scc = mastitisSccUplift(scc,1)` (+300) | `advanceHerdForTick`; `dairy-operations.ts#mastitisRiskFromBedding`, `#mastitisSccUplift` | Lower future milk price and yield (`max(0.4, 1-0.2*mastitis)`) |
| Run SCC diagnostic above threshold | `scc = herd.scc + 300`; `mastitis + 1`; a `TreatmentRecord` with 16-tick withdrawal | `herd-health-programme.ts#runHealthDiagnostic` | Veterinary cash `800`; milk sale blocked 16 ticks |
| Fail the cooler / hot spell | `tankTempC` from `nextTankTempC`; `dumpShare` from `tankDumpShare`; at `>= 9 C` `productUnits` zeroed and a dump loss posted | `dairy-operations.ts#dairyTankTick`, `#nextTankTempC`, `#tankDumpShare`; `livestock-tick.ts#finalizeHerdTick` | `losses` debit / `livestock_sales` credit `dumpedMilkLossCents`, NAV-neutral pair |
| Hold milk too long | No lot mutation; sale computes `milkSpoilageShare` from `lastMilkDay` and cuts `revenueCents` | `dairy-operations.ts#milkSpoilageShare`; `sellLivestockProduct` | Lower sale proceeds |
| HPAI infection | `milkHoldUntilTick = currentTick + dairyHpaiMilkHoldTicks()` (14 days x 4) | `livestock-reportable.ts#applyDairyHpaiMilkHold`; called from `livestock-disease.ts#advanceHerdDisease` and `#orderStandstill` | Collect and sale refuse while active |
| Positive antibiotic screen | `antibioticScreenPositive` persisted by `milk_screen`; collect and sale refuse | `registry-livestock.ts#milkScreenLivestock` | No milk lot can be minted or sold |
| Treat mastitis | `mastitis: 0`, `scc <= 80`, new treatment with 16-tick withdrawal | `animal-care.ts` `manage_dairy action=treat_mastitis` | `VET_VISIT_FEE_CENTS` `8000` cash; sale blocked 16 ticks |
| Dry off | `lactationDay: 305`, `productUnits: 0`, `mastitis - 1`, `scc <= 300` | `registry-livestock-husbandry.ts#dryOffLivestock` | Milk stops; feed demand falls (`dryCow` 0.65 ration) |

## Notes

- The tank mutation is genuinely stateful: `nextTankTempC` reads the prior `tankTempC`, adds a
  passive ambient leak `min(4, (ambient - temp) * 0.12)`, subtracts cooler capacity, and clamps
  to `[3, ambient]`, rounded to `0.1 C`. A caller thermometer argument is echoed as
  `observedTankTempC`/`ignoredArgs`, never written (`collectLivestock`).
- `headWeightedTankTempC` is deliberately unclamped (head-weighted mean across herds), so a warm
  herd cannot be averaged into a pass.
- A blocked collect during withdrawal/hold/quarantine returns the input state unchanged, so no
  lot is minted; milk already accrued stays on the herd (see finding `DC-01`).

Result: **PASS**.
