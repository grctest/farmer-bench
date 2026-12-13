# Verification - apiary-to-orchard pollination-grade farmer

Fixed setup: seed `42`, ruleset `realism_v1`, scenario "standard diversified farm", horizon 365 days.

## Probed?

No. No dispatcher probe was authorized; runtime behavior is **not re-probed**. No full test suite, check chain or live model provider was run. Claims are **source-verified**.

## Verified (source-verified)

- Contract offers expose bloom window, acres and `requiredHives` (`src/farmbench/tools/livestock/registry-apiary-contracts.ts#pollinationOffers`).
- Deposit, refund and settlement once keys (`src/farmbench/engine/apiary-booking-fee.ts`).
- Field attribution from live contracted colonies and field-bound seams (`src/farmbench/engine/bees.ts#rentedHivesForField`, `#effectiveHives`).
- Shared pollination path at flowering and harvest (`src/farmbench/engine/agronomy-field-weather.ts#canonicalPollinationFactor`, `src/farmbench/engine/bees.ts#pollinationFactor`, `#pollinationSensitivity`; call sites in `agronomy.ts` and `crop-completion-harvest.ts`).
- Contract bloom-spray evidence from persisted work orders (`src/farmbench/engine/apiary-gates.ts#contractBloomSpray`).
- Apiary fallout priced into standing, fee and colony health (`src/farmbench/engine/apiary-quality.ts#beekeeperFallout`; `src/farmbench/engine/bees.ts#createApiarySystem`).
- Fruit-side bee hazard is yield-only (`src/farmbench/engine/crop-quality.ts#beeHazardYieldFactor`; `crop-completion-harvest.ts`).
- Bearing ages and horizon disclosure (`src/farmbench/engine/perennial-blocks.ts#PERENNIAL_PROFILES`, `#harvestBlock`, `#perennialBlockView`).
- NAV single authority (`src/farmbench/engine/scoring.ts#computeNav`).

## Not verified

- Any runtime pollination factor, fruit grade, apiary fee, standing change or NAV figure.
- Whether a fixed-seed 365-day run reaches terminal state without harness faults.
- Economic viability of the orchard + apiary pairing.

## Queries used

- `grep "pollinationFactor|rentedHivesForField|pollinationSensitivity("` across `src/farmbench`.
- `grep "contractBloomSpray"`, `grep "bloomSpray"`.
- `grep "beeHazardLoss"`, `grep "beeHazardYieldFactor"`.
- `grep "yearsToBearing|bearingAgeYears"`.
- Direct reads of the cited files and `lat.md/livestock.md`, `lat.md/crops.md`, `lat.md/enterprise-economics.md`, `lat.md/weather.md`.

## Environment limitations

None. No Input/output error was encountered.
