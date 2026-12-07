# Stage 4 — Conversion

Does `convertFieldToEnergy` make a real state change, and does sunlight change
energy output?

## Verdict: Fully functional

## Evidence matrix

| Gate | Status | Evidence |
| --- | --- | --- |
| Exposed | Yes | `convert_field_to_energy` tool (`diversification.ts:236`) |
| Reachable | Yes | Registered in `diversificationToolEntries` |
| Executed | Yes | `convertFieldToEnergy` (`diversified-enterprises.ts:571`) |
| Effective | Yes | Posts capital to `equipment`, records a structure, sets `energyUse` |
| Observable | Yes | Returns `siteId`, `capacityKw`, `paybackYears`, `navDeltaCents` |
| Settled | Yes | Ledger + persisted `EnergySite` (`diversified-enterprises.ts:645-698`) |
| Repeatable | Yes | `ALREADY_CONVERTED` guard (`591`) |

## Per-stage trace

- Gates: no crop stand (`FIELD_HAS_CROP`, enabling `terminate_crop`), not already
  converted, record cap, funds (`diversified-enterprises.ts:583-614`).
- Capital post: `equipment` debit / `cash` credit (`619-627`); decommission
  liability to `accounts_payable` (`628-644`).
- Structure: condition 100, resale value, added to `state.structures`
  (`675-685`), so NAV and forced-liquidation haircuts apply.
- Field: `energyUse` seam stops crop development (`660-668`).
- Capacity: `acres * capacityKwPerAcre` (`655-658`).
- Sunlight → output: `energyKwhForDay(solarMj, capacityKw, PR) =
  capacity*PR*solarMj/3.6` (`diversified-enterprises.ts:111-120`).

## What works

Conversion is a genuine, priced, persisted state change, and output is linear in
solar radiation.
