# Findings and fixes — The TMR mixer wagon (`tmr_mixer`)

Ranked Critical / High / Medium / Low. Every finding names the exact source symbol to change and a paired positive and negative regression scenario. No source, test, catalog, config or `lat.md/` file was modified during this audit.

| ID | Severity | Status | Title |
|---|---|---|---|
| TMR-TANK-FUEL | High | Open (source-verified this pass; prior label "historical, not re-verified" upgraded) | The wagon's virtual fuel tank cannot be refuelled; the mix loop dead-ends at the 5 L reserve |
| TMR-TANK-CATALOG | Medium | Open | No catalog fuel tank; `mix_tmr` uses a hard-coded 100 L `TMR_DEFAULT_TANK_CAPACITY_L` |
| TMR-USED-NAV | Medium | Open | Used purchase mints NAV ~59% below the 1,800,000¢ price |
| TMR-PAD-CONDITIONS | Medium | Open | Bad-yard/feed conditions are caller-declared, not state-derived |
| TMR-SHORT-COMPONENT-HINT | Low | Open | `INSUFFICIENT_INVENTORY` on a short component names no enabling tool |

No Critical findings. See the [README index](README.md) for counts and "Resolved since prior audit".

---

## TMR-TANK-FUEL — High — Open

**Claim.** `mix_tmr` draws diesel from `selected.fuelTankL ?? TMR_DEFAULT_TANK_CAPACITY_L` (100 L) and persists `fuelTankL` after each mix, but the `refuel` tool refuses the wagon: `refuelToolEntry` returns `POWER_UNIT_REQUIRED` whenever `machine.fuelCapacityL === undefined && catalogEntry.fuel_capacity_l === null`. The TMR mixer has `fuel_capacity_l: null`, `catalogFuelStamp` returns `{}`, and `mix_tmr` never stamps `fuelCapacityL` (it only conditionally copies an existing one). Both `source: 'yard'` and `source: 'pump'` hit the same guard. After ~19 mixes the usable tank reaches the 5 L floor and `FUEL_RESERVE_LOW` names `refuel` as the enabling tool — but that tool cannot refuel the wagon. The mix loop dead-ends with no recovery action.

**Evidence.** source-verified: `tools/registry/inputs.ts` lines 978–992 (`tankBeforeL`, `FUEL_RESERVE_LOW`, `enablingTool: 'refuel'`), lines 1060–1070 (writes `fuelTankL`, copies `fuelCapacityL` only if present); `tools/registry/machinery-logistics.ts#refuelToolEntry` lines 879–899 (`POWER_UNIT_REQUIRED`); `tools/registry/machinery.ts#catalogFuelStamp` lines 153–173; `catalog/data/equipment.json#tmr_mixer` (`fuel_capacity_l: null`).

**Fix.** `src/farmbench/tools/registry/machinery-logistics.ts#refuelToolEntry` — allow a machine that carries an on-board `fuelTankL` (or a `specialist` with `fuel_l_per_hour > 0`) to be refuelled even without `fuelCapacityL`; choose capacity from `machine.fuelCapacityL ?? catalogFuelCapacity ?? defaultFuelCapacityL(kind)`. Complement in `src/farmbench/tools/registry/machinery.ts#catalogFuelStamp`: stamp a published `fuelCapacityL`/`fuelTankL` for a fuel-burning specialist so the wagon is not classified as a tractor-fed implement. Keep the `FUEL_RESERVE_LOW` code non-destructive and keep `enablingTool: 'refuel'`.

**Regression scenarios.**
- Positive: mix the wagon down to the 5 L reserve, call `refuel` with a positive integer `litres`, and confirm `fuelTankL > 5`, `fuelCapacityL` published, and a subsequent `mix_tmr` returns `OK` with a new ration lot and one fuel ledger posting.
- Negative: a `refuel` on a genuinely tractor-only implement with no tank still returns `POWER_UNIT_REQUIRED`, posts no cash and changes no state; a mix at the reserve with no successful refuel returns `FUEL_RESERVE_LOW` and creates no ration lot, no wear and no fuel debit.

---

## TMR-TANK-CATALOG — Medium — Open

**Claim.** The `tmr_mixer` catalog row has `fuel_capacity_l: null`, so the mix handler falls back to the hard-coded 100 L `TMR_DEFAULT_TANK_CAPACITY_L` and the status tool cannot publish a published capacity. A catalog edit cannot tune the tank and the agent cannot read it from the machine record.

**Evidence.** committed-artifact: `catalog/data/equipment.json#tmr_mixer` `fuel_capacity_l: null`; source-verified: `tools/registry/inputs.ts` line 127 (`TMR_DEFAULT_TANK_CAPACITY_L = 100`), line 978; `engine/machinery.ts#defaultFuelCapacityL` (100 L default for unknown kinds).

**Fix.** `src/farmbench/catalog/data/equipment.json` (`tmr_mixer.fuel_capacity_l`) — publish a real capacity (e.g. 100 L) consistent with the intended virtual tank, so `catalogFuelStamp`, `get_machinery_status` and `mix_tmr` all read one number and `refuel` can size the fill.

**Regression scenarios.**
- Positive: the catalog states a positive `fuel_capacity_l`; acquisition stamps `fuelCapacityL`/`fuelTankL` equal to it; `refuel` fills without overflow and `get_machinery_status` shows the same capacity.
- Negative: a missing or null catalog capacity never silently diverges between `mix_tmr` (100 L) and the status tool; the tool reports the missing authority rather than inventing a tank.

---

## TMR-USED-NAV — Medium — Open

**Claim.** A used wagon costs 1,800,000¢ but is minted with `fullConditionValueCents = equipment.purchase_price_cents` (the 3,500,000¢ new price) and `resaleValueCents = realisticResaleValueCents(...)`. With condition 58, 2,000 h (wear 0.40), 2 age-years (0.10) and the 0.25 haircut, NAV = 3,500,000 × 0.58 × 0.50 × 0.75 = **761,250¢** — about 58% below the price paid. The buyer takes a ~1.04M¢ NAV hole at acquisition.

**Evidence.** source-verified arithmetic: `tools/registry/machinery.ts` lines 1162–1196 (`fullConditionBasisCents = used ? equipment.purchase_price_cents : costCents`, condition 58, 2,000 h); `engine/machinery.ts#realisticResaleValueCents`, `#resaleValueAtCondition`; `engine/transaction-friction.ts#appraisalResaleCents` (wear `h/5000` cap 0.6, aging `yr×0.05` cap 0.4, haircut); `USED_MACHINE_SALE_HAIRCUT_PCT = 0.25`.

**Fix.** `src/farmbench/engine/machinery.ts#realisticResaleValueCents` (or the used-mint branch in `tools/registry/machinery.ts#machineryToolEntries`): choose one authoritative used-unit basis — either stamp `fullConditionValueCents = costCents` (the 1,800,000¢ actually paid) for used units, or stop re-applying the depreciation+haircut on the acquisition mint so the asset opens at its paid-in value and depreciates only through subsequent wear/age. Keep new-unit value unchanged.

**Regression scenarios.**
- Positive: buying a used wagon mints NAV equal to (or within a disclosed, documented haircut of) the 1,800,000¢ paid, and an immediate `sell_machine` realizes exactly the published condition/hours quote once with no double haircut.
- Negative: a used purchase followed by an immediate sale never realizes less than the published condition/hours basis, and the opening NAV delta equals (sale quote − price paid) exactly once with no unexplained ~1M¢ drop.

---

## TMR-PAD-CONDITIONS — Medium — Open

**Claim.** `mix_tmr` accepts `padWaterFraction`, `padTemperatureC`, `trafficOverride`, `silageFrozen` and `haySoaked` as caller arguments and uses them to apply mud/frozen/forced wear and fuel penalties and to refuse or force a mix. No persisted yard-pad or feed-condition state exists, so the agent can declare perfect conditions and avoid every penalty; `buildObservation.tmrMixing` reports only what the caller declared. The "worst yard conditions" are not simulated states.

**Evidence.** source-verified: `tools/registry/inputs.ts` schema lines 633–643 and handler lines 889–946; `engine/machinery.ts#weatherWearMultiplier`, `#terrainFuelUplift`; `engine/observe.ts#buildObservation` lines 4027–4053.

**Fix.** `src/farmbench/tools/registry/inputs.ts#inputsToolEntries` (`mix_tmr` invoke): derive pad water fraction and temperature from `weatherForRunDay`/a persisted yard-pad seam (falling back to the current calendar freeze prior), and source silage-frozen/hay-soaked from persisted feed-lot stamps; treat caller-supplied values as request labels echoed in `ignoredArgs`, or accept them only as an explicit `trafficOverride`-style choice with the state truth still applied for settlement.

**Regression scenarios.**
- Positive: with a genuinely muddy/frozen pad in state, a `mix_tmr` call applies the 2.5/1.6/1.5 wear and fuel multipliers without the caller asserting them, and the observation shows the state-derived condition.
- Negative: a caller label of dry/warm conditions cannot zero out a state-derived mud penalty; a forced job still records `trafficOverride: true` and the priced consequence on the ration lot.

---

## TMR-SHORT-COMPONENT-HINT — Low — Open

**Claim.** When a ration component is missing or its lot is short, `mix_tmr` returns `INSUFFICIENT_INVENTORY` with `missing[]` or `lotId`/`component` but no `enablingTool`, so the agent is not told which action supplies the missing feed.

**Evidence.** source-verified: `tools/registry/inputs.ts` lines 676–685, 697–715.

**Fix.** `src/farmbench/tools/registry/inputs.ts#inputsToolEntries` (`mix_tmr` invoke): add `enablingTool` (e.g. `place_input_order`/`buy_product`) and the missing `productId` to the `INSUFFICIENT_INVENTORY` data, consistent with other machinery rejections.

**Regression scenarios.**
- Positive: a mix with no mineral-mix lot returns `INSUFFICIENT_INVENTORY` with `missing: ['mineral-mix']` and `enablingTool` naming the feed-order tool; calling that tool and retrying succeeds.
- Negative: the rejected mix creates no ration lot, posts no fuel/wear ledger line and leaves inventory and herd state unchanged.

---

Back to the [README index](README.md).
