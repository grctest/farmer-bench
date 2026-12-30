# 03 — Dump decisions: `tankDumpNotice`, forced dumps and what is actually removed

**Stage goal:** when the cold chain breaks, saleable milk is removed, the loss is posted, and the agent can see why.

## The dump authority

`tankDumpShare(tankTempC)` (`src/farmbench/engine/dairy-operations.ts` ~568) is the single graded gate:

- `<= TANK_TEMP_SAFE_MAX_C` (4 °C) → `0`
- `>= TANK_TEMP_FULL_DUMP_C` (9 °C) → `1`
- linear in between, rounded to 0.001.

`tankDumpNotice({ herdId, isDairy, night, coolerFailure, dumpShare, productUnits, tankTempC })` (~626) returns a notice with `code`:

- `WARM_TANK` when the tank is warm but no cooler event is active (reachable after a failure recovers or on a hot day with a weak cooler);
- `COOLER_FAILURE` when `coolerFailure` is set;
- `null` when nothing is at risk.

It is emitted from `finalizeHerdTick` (`livestock-tick.ts` ~612) on Night and re-projected as an observation alert (`observe-alerts.ts` ~2154, "Same authority as the Night tick").

## What each consumer does with `dumpShare`

| Consumer | Behaviour |
|---|---|
| Night production (`livestock-tick-helpers.ts#productUnitsPerHead`) | `dailyMilk × (1 - dumpShare)`; **0** at `dumpShare >= 1` |
| Night dump (`livestock-tick.ts` ~631) | on `dumpShare >= 1`: post `Dumped bulk milk loss` debit `losses` / credit `livestock_sales` via `dumpedMilkLossCents(heldUnits)` and set `productUnits: 0` |
| `collect` (`registry-livestock.ts#collectLivestock`) | `milkAndBlock` uses `tankCoolingOk` (≤ 4 °C): anything above 4 dumps the **entire** `stockUnits` with `COOLER_FAILURE` and no ledger entry (F4) |
| `sell_product` (`registry-livestock-sales.ts#sellLivestockProduct`) | `dumpShare >= 1` → refuse `COOLER_FAILURE`; otherwise `revenue × (1 - dumpShare)` plus `milkSpoilageShare(tankTempC, 24 × daysUncollected)` |
| `resolve_night_emergency kind=cooler_failure` (`labor.ts` ~1821) | **uncovered**: posts `dumpedMilkLossCents({productUnits: 1})` per dairy herd and zeroes every dairy herd (F1) |

## What works

- A night-time full dump really removes the milk (`productUnits: 0`) and posts a real cash-neutral `losses`/`livestock_sales` ledger entry (probe: 1,200 units at 9 °C → `losses` debit ≈ 38 ¢/unit × 1,200, no cash movement). Pinned by `tests/unit/entity-readiness/equipment-bulk-milk-tank.test.ts` "a warm night dumps the load and debits losses without touching cash".
- The graded share is honoured on both production (so milk keeps arriving at 50% as the tank warms) and the sale path (a 6 °C tank sells at 60%).
- There is no `dump_milk` verb; the dump is automatic and the guide says so (`src/farmbench/tools/livestock/lifecycle-verbs.ts`), so a player cannot dodge the loss.
- `WARM_TANK` is no longer dead code: it is reachable on hot days with a healthy but under-sized cooler.

## What is broken or misleading

1. **The night-emergency cooler path fabricates and multiplies the loss** (High, F1). An uncovered `resolve_night_emergency kind=cooler_failure` posts a fixed 1-unit loss per dairy herd and then zeroes the entire bucket; probe showed 1,500 units destroyed for 76 cents. It is also not gated on an active `cooler_failure` event, so it can be invoked on any day.
2. **No action ends an active cooler-failure event** (High, F2). `service_cooler` bought during the event does nothing, and the catalog duration (2 ticks × 3 °C) guarantees 3 → 6 → 9 °C = full dump. Only a precisely-timed `cool_tank` between the ticks can downgrade it.
3. **Collect turns a graded 4–9 °C tank into an all-or-nothing dump** (Medium, F4). The docs promise a graded partial dump at sale; an agent that calls `collect` at 6 °C loses 100% of the bucket with no `losses` posting.
4. **`COOLER_FAILURE` notice wording is premature** (Low, F8): the message says "milk dumped" even when `dumpShare === 0` and nothing has been dumped yet.
5. **Power outages masquerade as cooler failures.** `!powerAvailable(state)` sets `coolerFailure`, so a blackout raises `COOLER_FAILURE` and the notice's enabling tool points at the tank, not power (see F5).

## Verdict for this stage

**Consequential but with a broken side door.** The real warm-tank dump is solid; the night-emergency override is the hazard.

**Evidence:** `source-verified` + `runtime-probed` (seed `1`).

