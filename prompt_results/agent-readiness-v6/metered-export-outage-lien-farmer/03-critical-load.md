# 104 Stage 3 — Critical load

Question: do generator auto-transfer and fuel burn keep required chores alive on carried outage nights; is a notice-only standby switch a finding?

| Gate | Evidence (source-verified) | Verdict |
|---|---|---|
| Exposed | `buy_automation` (generator_auto_transfer profile, `automation-profiles.ts:148`) and infrastructure generator registration (`infrastructure.ts:173-180`, `GENERATOR_REGISTRATION_KW=20/FUEL_L=100`, `power-system.ts:98-99`); `refuel_generator` named as enabling tool in notices | Pass |
| Reachable | Both install paths call `installGenerator(state,kw,fuel)` (`automation-assets.ts:227-233`; `infrastructure.ts:175-179`) setting `autoTransfer=true`, kW, fuel (`power-system.ts:456-500`) | Pass |
| Executed | Night: `runNightAutomations` evaluates rules, then `advancePowerNight` (`automation.ts:805-807`); carrying nights burn `generatorNightFuelLitres` (load-based, 1L floor, `power-system.ts:328-335`) and post utilities/cash fuel cost (:353-372,410). Automation effects execute only when serviced+powered (lat scheduler#Capital automation); generator effect itself is notice-only (`automation-effects.ts:599-609`) **but** capacity/fuel were installed at purchase and burn is real in `advancePowerNight` — not notice-only overall | Pass |
| Effective | `powerAvailable` requires usable generator ≥ installed automation load (`power-system.ts:215-224`); load-shedding mode is published skip-all (`POWER_LOAD_SHEDDING_MODE`, :730) — no per-order shedding claim | Pass |
| Observable | Low-reserve alert (`lowGeneratorReserveAlert`, :776-799, <2 nights → `refuel_generator`); exhausted notice (:387-404); `get_power_status` publishes fuel/capacity | Pass |
| Settled/durable | Fuel litres deducted once per carried night (:377-380); ledger cash re-derived from posted ledger (:408-411) | Pass |
| Repeatable | Refuel path named in every alert; second outage after restore reuses same seam | Pass (runtime not probed) |

**Residual (F104-03, Low; narrows prompt M104-02):** `generatorUsable` (`power-system.ts:132-152`) returns true when automation assets exist but none is a generator (legacy/infrastructure generator works — prompt's general claim no longer holds), **but** if a `generator_auto_transfer` asset exists with `conditionPct<=0`, it returns false even when a separate live infrastructure generator is installed. A dead automation asset thus poisons a live registered generator.

**Stage verdict: Functional (source-verified) with F104-03 Low. Runtime not re-probed.**
