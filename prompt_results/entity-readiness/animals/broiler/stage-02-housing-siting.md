# Stage 2 — Housing and siting (broiler)

Intent: warm brooder → clean pen; cold/overcrowded housing and predation penalize; no range egg premium.

## Evidence matrix

| Claim | Class | Evidence |
|---|---|---|
| Housing caps | source-verified | `HERD_HOUSING_CAPS.broiler=2500` (`livestock-constants.ts:52`); buy-side mirror at `registry-livestock-sales.ts:1317`; sync via `divergentHerdCapacitySpecies:67-73`. |
| Brooder heat / microclimate | source-verified | `manage_livestock` schema exposes `microclimate (brooderTempC, creepZoneWarmed, predatorProofed, airflowHours)` (`tools/livestock/livestock.ts:90`); `livestock-husbandry.ts#microclimate` consumers. |
| Bedding/wet bed penalty | source-verified | `care.ts#beddingStalenessPenaltyPerDay:337-343` consumed by `livestock-tick.ts:514-520`; `BEDDING_DRY_DAYS=7`. |
| Predation available | source-verified | `predation.ts#predationRisk:364`, surfaced via `predationRiskView`. |
| No egg premium | source-verified | `eggHousingPremiumMultiplier:244-256` returns 1 unless `herd.speciesId === 'layer'`; any broiler housing advertising an egg premium would be drift. |

## Works / gaps
Caps and microclimate are state-derived; the no-premium rule is enforced. Brooder-to-pen transition is a husbandry state but no dedicated `broiler` housing-cap tool was probed. Dispatcher reachability **not re-probed**.

## Fix / regression
Add `brooderTempC`, pen capacity and bedding age to flock observation. +: warmed brooder → no cold penalty; −: cold/wet bed → health/gain penalty, no egg premium anywhere.
