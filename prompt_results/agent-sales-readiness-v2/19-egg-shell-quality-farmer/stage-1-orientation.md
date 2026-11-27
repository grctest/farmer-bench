# Stage 1 — Orientation

Check: Does `buildObservation` expose shell quality, housing tier and egg sale terms before marketing?

## What works

`buildObservation` (`src/farmbench/engine/observe.ts:2280-2287`; sales slices at `observe-views.ts:601`) publishes livestock/cull and credentials views but no egg-shell/housing sale slice. The `poultry` tool reports `shellQualityPct` on batch rows (`src/farmbench/tools/registry/poultry.ts:248`) and `housing` rows are exposed through `getHousingGuide` (`tools/registry/foundation.ts:240-316`). [[lat.md/community-welfare#Housing and pasture]]

## What is broken or missing for an AI agent

An agent cannot see `shellQualityPct`, `eggHousingPremium` or the payable `productQualityMultiplier` before calling `sell_product`. [[lat.md/livestock#Poultry lifecycle and hatchery]] describes shell drift but not a sale-facing readout.

## How to fix

Add an egg sale slice with `shellQualityPct`, `housingKind`, `eggHousingPremium`, `productQualityMultiplier` and enabling tool `sell_product`.

## Evidence

Source-verified by the cited file/symbol pairs and live-caller chains; no runtime dispatcher probe was executed.
