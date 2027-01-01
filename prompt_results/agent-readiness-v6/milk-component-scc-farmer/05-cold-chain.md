# 05 — Cold chain

## Scope

Trace `manage_dairy action=cool_tank|service_cooler|bind_tank`, per-tick
warming/cooling, dump shares, notices, recovery, and Night emergency effects.

## Stage verdict

**Partially functional (source-verified).** The per-tick tank model, paid cool-down
and cooler service, graded dump share, notices and Night full-dump loss are live
and share one temperature authority. Remaining defects: a capacity gate that is off
by one and ignores the incoming lot (MC-04), and an alert that misses power-outage
cooler failure (MC-09).

## Evidence matrix

| Gate | Public surface | Registration → availability | Handler / engine | Persisted state | Evidence |
|---|---|---|---|---|---|
| Exposed | `manage_dairy action=bind_tank` | `animalCareToolEntries`, order 94.5, phase `M/A/E` | `bulkTankServiceable` guard; writes `herd.tankMachineId` | `tankMachineId` | source-verified |
| Exposed | `manage_dairy action=cool_tank` | same | `COOL_TANK_COST_CENTS = 900`; sets `tankTempC = TANK_TEMP_TARGET_C` (3) | `herd.tankTempC` | source-verified |
| Exposed | `manage_dairy action=service_cooler` | same | `COOLER_SERVICE_COST_CENTS = 4500`; writes `cooler.capacityCPerTick = servicedCoolerCapacityCPerTick(ambientC)` | `herd.cooler` | source-verified |
| Reachable | cooler failure source | `advanceHerdForTick` sets `coolerFailure = event('cooler_failure') || !powerAvailable(state)` | `isEventActive`, `powerAvailable` | event state | source-verified |
| Executed | per-tick model | `dairyTankTick` → `nextTankTempC` in `advanceHerdForTick` | ambient conduction (`0.12`, cap `4`), failure rise `3`, recovery `1.5`, capacity removal, clamp to `[3, ambient]` | `herd.tankTempC` | source-verified |
| Effective | dump share | `tankDumpShare`: 0 at `<=4C`, 1 at `>=9C`, linear between | factored into `productUnitsPerHead` (milk scaled by `1 - share`; `>=1` → 0) and `tankDumpNotice` | `herd.productUnits`, `WARM_TANK`/`COOLER_FAILURE` notices | source-verified |
| Effective | Night full dump | `finalizeHerdTick` posts `dumpedMilkLossCents` and zeroes `productUnits` | `losses` debit / `livestock_sales` credit | ledger | source-verified |
| Effective | sale-side graded dump | `sellLivestockProduct` applies `tankDumpShare` and `milkSpoilageShare` to revenue; `tankTempC > 9` refuses `COOLER_FAILURE` | `milkOutletBlock`, `milkSpoilageShare` | cash | source-verified |
| Observable | recovery actions | `get_dairy_status` publishes `tankTempC`, `cooler`, `requiredCapacityCPerTick`, `holdsTarget`, `dumpShare`; `enterpriseAlerts` publishes `dairy:<id>WARM/COOLER` | — | derived | source-verified |

## Trace detail

- **Temperature authority:** `headWeightedTankTempC` (in `dairy-operations.ts`)
  powers `bulkTankObservation`, used by `get_dairy_status` (single herd) and the
  sale gate (all dairy herds). `nextTankTempC` is unclamped upward so a warm herd
  cannot hide behind an average.
- **Cooler capacity:** `coolerForHerdWithTank` uses `herd.cooler` (default
  `COOLER_DEFAULT_CAPACITY_C_PER_TICK = 1.5`) multiplied by the bound tank's
  condition and thermostat lapse factor (`THERMOSTAT_LAPSE_CAPACITY_FACTOR = 0.6`),
  returning 0 when the tank is not serviceable. `service_cooler` installs
  `min(5, max(1.5, requiredCoolerCapacityCPerTick(ambient)))`.
- **Per-tick math:** `nextTankTempC = clamp(current + passive + failure - removal,
  target=3, ambient)`; `passive = min(4, max(0, (ambient - current)*0.12))` when
  ambient is supplied and the cooler is not failed; a failure adds `3 C` and zeroes
  removal. Recovery at the default 1.5 C/tick brings a 9 C tank to 4 C in ~4 ticks.
- **Dump share:** `tankDumpShare(4)=0`, `tankDumpShare(9)=1`; at 6.5 → 0.5.
  `productUnitsPerHead` scales the accrued milk by `(1 - dumpShare)` (returns 0 at
  full dump); `tankDumpNotice` emits `WARM_TANK` (no failure event) or
  `COOLER_FAILURE`.
- **Night emergency:** a full dump at Night posts `dumpedMilkLossCents` once (the
  herd's `productUnits` is then zeroed in the tick) — a real loss, not a silent
  delete. The event-driven `coolerFailure` also drives the `tankDumpNotice` code.
- **Sale-side recovery:** a warm (4–9 C) tank is settled with a graded reduction
  `(1 - dumpShare)` plus `milkSpoilageShare(tankTempC, uncollectedHours)`; at ≥ 9 C
  the sale is refused `COOLER_FAILURE`.
- **Paid actions vs persisted truth:** `cool_tank` and `service_cooler` write the
  same `herd.tankTempC` / `herd.cooler` the tick reads; both are phase-gated to
  `M/A/E` so a Night emergency cannot be manually mitigated in the same tick.

## Gaps

- **MC-04 (Medium):** see [06-sale.md](06-sale.md) — the bulk-tank capacity gate in
  `collectLivestock` compares `usedL > tank.milkCapacityL` (off by one) and does
  not add the incoming lot's litres; no invariant bounds occupancy.
- **MC-15 (Medium):** the graded dump share is applied twice — once in
  `productUnitsPerHead` when the tick accrues milk (`× (1 - dumpShare)`) and again
  in `sellLivestockProduct` at settlement plus `milkSpoilageShare`. A sustained
  6 C tank loses `0.64` of a load, not the documented `0.4`.
- **MC-09 (Low):** `enterpriseAlerts` recomputes `coolerFailure` from only the
  event (`isEventActive('cooler_failure')`) and omits `!powerAvailable(state)`, so
  a power-outage warm tank raises no `WARM_TANK`/`COOLER_FAILURE` alert until the
  next tick's notice.
- No runtime probe of a failure→warm→dump→recover cycle was run.

## Post-remediation (2026-12-31)

- **MC-04 — fixed:** `assertLivestock` bounds `bulkTankOccupancyLitres` against
  the bound tank's `milkCapacityL`; `finalizeHerdTick` clamps to the space actually
  left after other herds/lots and posts a `dumpedMilkLossCents` loss for overflow
  instead of silently dropping units.
- **MC-15 — fixed (in tree):** accrual is no longer scaled by `(1 - dumpShare)`;
  the graded share is applied once at settlement.
- **MC-09 — fixed:** `enterpriseAlerts` now treats `!powerAvailable(state)` as a
  cooler failure and raises `dairy:<id>:COOLER` with `enablingTool: manage_dairy`.
- **MC-08 — fixed (in tree):** both readouts use `coolerForHerdWithTank`.
