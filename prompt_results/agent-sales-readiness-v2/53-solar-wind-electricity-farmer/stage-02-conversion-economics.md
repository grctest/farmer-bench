# Stage 3-4: Conversion and economics

## Evidence matrix

| Gate | Public surface | Registration / availability | Handler | Engine mutation | Night caller | Persisted state | Observation / alert | Ledger / NAV | Source symbol | Evidence |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Conversion | `convert_field_to_energy` (hand-written schema; requires `technology`, `fieldId`/`field_id`) | order 131, `registry/diversification.ts:191-258` | `convertFieldToEnergy` | sets `field.energyUse`, adds structure, appends `energySites` | none | `fields[].energyUse`, `structures[]`, `extendedSystems.diversified.energySites` | `OK` data: capital, annual revenue, payback, nav delta, liability | posts `equipment`/`cash` and `losses`/`accounts_payable` | `engine/diversified-enterprises.ts:571-720` | source-verified |
| Economics | `ENERGY_ECONOMICS` | published constant | n/a | n/a | n/a | n/a | surfaced by status and conversion data | defines capital and annual revenue | `engine/diversified-enterprises.ts:84-92` | source-verified |

## Trace

- Conversion is a real state mutation, not a notice: it refuses a field with a standing crop (`FIELD_HAS_CROP`, enabling `terminate_crop`) or an already converted field, charges `capitalCents` in cash, records a structure with `resaleValueCents = capital * DIVERSIFIED_RESALE_SHARE`, stamps `field.energyUse`, and appends an `EnergySite` carrying `capacityKw`, `performanceRatio`, `annualRevenueCents` and `decommissionLiabilityCents` (`engine/diversified-enterprises.ts:571-720`). Because the field is stamped `energyUse`, crop development on it stops.
- Affordability is real: insufficient cash returns `INSUFFICIENT_FUNDS` with `requiredCents`, `cashCents`, `maxLineCents` and `enablingTool: borrow_operating_line` (`engine/diversified-enterprises.ts:600-614`).
- Economics define an actual obligation, but only at conversion and divestiture: the decommission liability is `capital * DIVERSIFIED_DECOMMISSION_SHARE` (10%) and is posted immediately as `losses` debit / `accounts_payable` credit (`engine/diversified-enterprises.ts:616-644, 270`). The cash leg is paid only through `retire_enterprise` (`registry/diversification.ts:699-771`). There is no end-of-life event that settles it (see stage 3-7).
- Per-acre economics: solar capital 900,000 / annual 120,000; wind capital 1,400,000 / annual 160,000 (`engine/diversified-enterprises.ts:84-92`). Payback is 7.5 and 8.75 years respectively (`:379-382`), i.e. beyond a single 365-day season, so the annual cash is the only in-season return.
