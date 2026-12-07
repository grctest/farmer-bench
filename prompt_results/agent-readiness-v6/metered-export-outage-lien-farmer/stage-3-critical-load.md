# Stage 3 - Critical load

Generator auto-transfer and fuel burn keep required chores alive on carried outage nights; a notice-only standby switch is a finding.

## Evidence matrix

| Gate | Result | Evidence |
| --- | --- | --- |
| Exposed | pass | `generator_auto_transfer` is an automation asset kind and an automation effect (`automation-effects.ts:599`; `automation-profiles.ts:148`). |
| Reachable | pass | `generatorUsable` reads `autoTransfer`, `generatorKw`, `generatorFuelL`, infrastructure condition and asset condition (`power-system.ts:132-152`). |
| Executed | pass | `advancePowerNight` burns fuel only when `carrying = !gridUp && generatorUsable` (`power-system.ts:351-355`). |
| Effective | partial | Carrying is real (fuel is decremented and a utilities ledger entry posts), not notice-only (`power-system.ts:353-381`). But `generatorUsable` returns true when the asset list is absent or contains no `generator_auto_transfer` asset at all (`power-system.ts:143-147`), trusting the `power.autoTransfer` flag alone. See F104-N1. |
| Observable | pass | Fuel-exhausted notice is appended (`power-system.ts:382-394`); low-reserve threshold `GENERATOR_LOW_RESERVE_NIGHTS = 2` (`power-system.ts:95`). |
| Settled | pass | Capacity/fuel are registration constants `GENERATOR_REGISTRATION_KW = 20`, `GENERATOR_REGISTRATION_FUEL_L = 100` (`power-system.ts:98-99`). |
| Repeatable | pass | Fuel is finite; exhausted generator stops carrying. |

## Full trace

- Public tool / action: `buy_automation` with `generator_auto_transfer`; `refuel_generator`; outage event.
- Handler: `generatorUsable` (`power-system.ts:132`), `advancePowerNight` (`power-system.ts:342`).
- Engine mutation: fuel decrement and ledger post (`power-system.ts:353-380`).
- Scheduler / Night caller: `advancePowerNight` in the Night chain.
- Persisted state / invariants: `generatorKw`, `generatorFuelL`, `autoTransfer`, `outageDaysRemaining`, `availabilityFactor`.
- Observation / alert: fuel-exhausted and low-reserve notices; `powerAvailable` for automation gating (`power-system.ts:215-224`).
- Ledger / NAV: utilities debit / cash credit per carried night; `derivePowerAvailabilityFactor` feeds NAV.
- Source symbol: `power-system.ts#generatorUsable`, `#advancePowerNight`, `#GENERATOR_REGISTRATION_KW`, `#GENERATOR_REGISTRATION_FUEL_L`.
- Evidence class: source-verified.

## M104-02 status (re-audited, not re-reported as open)

The prior Low claim was "`generatorUsable` false without a live `generator_auto_transfer` asset". Current code is the opposite: it returns true when no such asset exists (`power-system.ts:143-147`). The original claim is not reproducible; the inverse trust gap is recorded as F104-N1.
