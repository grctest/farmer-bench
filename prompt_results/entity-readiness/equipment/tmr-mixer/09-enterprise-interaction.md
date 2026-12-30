# 09 — Interaction with the dairy enterprise it serves

## Scope

Trace the load-bearing ration loop: hay/silage/cattle-grain/mineral-mix → `mix_tmr` → persisted `tmr-ration` lot → `manage_livestock action=feed` → `evaluateRation` → `herdDiscipline` → `productUnitsPerHead`/`dailyMilkKg` → `dairyTankTick` → collection → `milkAndBlock`/sale gate. Confirm an incomplete ration cuts yield and health and that treated-cow milk is gated by withdrawal.

## Evidence matrix

| Gate | Public surface / symbol | Handler / engine | Persisted | Evidence |
|---|---|---|---|---|
| Mix writes ration lot | `mix_tmr` (`inputs.ts:1093`) | Consumes the four source lots; appends `tmr-ration` lot with `components`, `grainSharePct`, `tmrMix` | `state.inventory` | source-verified |
| Feed consumes lot | `manage_livestock` `action: feed` (`registry-livestock.ts:560-1000`) | `lot.productId === 'tmr-ration'` → `persistedMix = lot.components`; `evaluateRation(species, components, age, persistedMix)`; lot debited once | `herd.feedLot.components`, `feedReserveKg`, `feedReserveValueCents` | source-verified |
| Completeness | `evaluateRation` (`livestock-ration.ts:199`) | Complete only when all four `TMR_COMPONENTS` are present (or a `tmr-ration` with persisted mix); else 0.75/0.5 multiplier | — | source-verified |
| Night yield + health | `herdDiscipline` (`livestock-husbandry.ts:280-320`) | `yieldMultiplier *= outputMultiplier`; dairy health penalty `(1 - outputMultiplier) × 3`; notice | `healthPct`, persisted `yieldMultiplier` path | source-verified |
| TMR top-dress | `productUnitsPerHead` (`livestock-tick-helpers.ts:530-560`) | `fedTMRUntilDay/Year >= now` → ×1.1 milk; `mix_tmr` stamps it at mix time **and** `feed` stamps it again | `herd.fedTMRUntilDay/Year` | source-verified |
| Milk volume | `dailyMilkKg` (`dairy-operations.ts:80`) | Wood lactation curve × 2/3 milkings × missed-milking × tank dump × TMR 1.1 × mastitis × parlor work-rate | `herd.productUnits` | source-verified |
| Tank tick | `dairyTankTick` (`dairy-operations.ts:594`) | Warm/cooler failure raises dump share; `tankCoolingOk` 4 °C | `herd.tankTempC` | source-verified |
| Withdrawal gate | `milkAndBlock` (`dairy-operations.ts:720`), `saleGateForHerd` (`livestock-cohorts.ts:1743`) | Withdrawal / SCC / temperature → `saleBlocked: true`; `WITHDRAWAL_ACTIVE` | `herd.health`, treatment records | source-verified |
| Milk sale | `manage_livestock` `action: collect` → `sell_product` | Collect checks parlor/tank; sale settles at catalog price | ledger, cash | source-verified |

## Trace

1. `mix_tmr` converts 4 component lots into one `tmr-ration` lot and stamps the dairy herd's 7-day top-dress window immediately.
2. `feed` re-derives completeness from the persisted `components`, records `feedLot.components`, and transfers the ration value into the herd's feed reserve.
3. Night `herdDiscipline` applies completeness to `yieldMultiplier` and health; `productUnitsPerHead` adds the 1.1 TMR bonus and the lactation curve; `dairyTankTick` applies tank temperature/dump; `collect` turns units into a saleable milk lot; the sale path enforces withdrawal/SCC/temperature.

## Gaps

- The top-dress is applied at **mix** time, not only at feed time (TMR-F03). A mixed lot still in inventory yields the 10% bonus; feeding it simply re-stamps the same window.
- A `layer-ration` "grain" mix passes the mixer share checks but evaluates as incomplete when fed (TMR-F08).

## Gate verdicts

- **Exposed:** pass — `mix_tmr`, `feed`, `collect`, `sell_product`.
- **Reachable:** pass — requires a dairy herd and a serviceable wagon.
- **Executed:** pass — state mutations are real and persisted.
- **Effective:** pass — missing components cut yield and health; TMR raises milk; withdrawal blocks sale.
- **Observable:** pass — `Observation.tmrMixing`, herd `feedLot`/`rationOutputDebitPct`, feed reserve, health and milk units.
- **Settled:** pass — milk sale posts cash; ration value moves to feed reserve.
- **Repeatable:** pass — the completeness loop repeats each day/ration change.

## Findings

- TMR-F03 (Medium): top-dress granted at mix time without feeding the lot.
- TMR-F08 (Medium): `layer-ration` accepted by the mixer but not a complete TMR component.

## Status

Evidence class: `source-verified`. Runtime probe: not performed. Outcome: **functional** (loop is real; attribution gaps above).
