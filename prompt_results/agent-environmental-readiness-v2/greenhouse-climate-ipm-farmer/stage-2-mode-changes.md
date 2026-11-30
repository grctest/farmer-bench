# Stage 2 — Mode changes

Purpose: check opt-in and mode changes are real cash decisions. **Verdict: working with fail-open defect M1**

## Design intent

`lat.md/crops.md#Greenhouse climate and IPM`: 400/2400/800 cents per night, shared Night pass incl. owner-only farms. [committed-artifact]

## Source verification

- `greenhouse-climate.ts:90-118` create seam; `:148-193` validate and set mode/setpoint/humidity.
- `labor-system.ts:16,698` shared Night caller; `:371-379` charges `CLIMATE_ENERGY_CENTS[mode] * greenhouseEnergyFactorForDay`.
- `chargeGreenhouseEnergy:297-298` skips when cash is short.

## Runtime probe

- `greenhouseEnergyFactorForDay('1',10,{mode:'heat',setpointC:24})` = 2.000; day 200 = 1.465 — heating demand is weather-derived.

## What works

State mutation, mode validation, fault blocking and nightly ledger posting are real; owner-only farms are covered by the shared pass.

## What is broken or missing for an AI agent

When cash is insufficient the ledger charge is skipped with no notice, so modes are free (M1).

## How to fix

Emit an unpaid-energy notice/alert on the cash-guard branch (M1).

## Evidence

[source-verified] + [runtime-probed].

## Renewal (current source)

Renewed 2026-11-30 against current `src/`: enableGreenhouseClimate (:90)/setGreenhouseClimate (:148) mutate state and charge CLIMATE_ENERGY_CENTS (:20) on the shared Night; energy fail-open (Medium) remains open.
