# Verification

## Fixed setup

Seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days. Runtime: **not re-probed** (no dispatcher probe authorized; no model/provider run).

## What was verified (source-verified)

- Contract offers carry bloom window and required hive count: `src/farmbench/tools/livestock/registry-apiary-contracts.ts:24-130`.
- Reserved colonies are excluded from the farm pool and credited to the contracted field: `src/farmbench/engine/bees.ts:751-831`.
- Pollination factor is consumed at flowering and harvest: `src/farmbench/engine/agronomy.ts:2047`, `src/farmbench/engine/crop-completion-harvest.ts:1198-1213`.
- Bloom-spray evidence is state-derived from work orders: `src/farmbench/engine/apiary-gates.ts:144-175`.
- Breach affects fee and standing: `src/farmbench/engine/apiary-quality.ts:1009-1026`, `bees.ts:1644-1709`.
- Bearing ages exceed the horizon: `src/farmbench/engine/perennial-blocks.ts:93-162`, warning `observe-alerts.ts:1017-1031`.

## What was NOT verified

- No runtime dispatch, no ledger/NAV reconciliation, no fixed-seed outcome. Economic viability is therefore unknown, not claimed.
- Whether the opening scenario contains a bearing orchard block (depends on catalog opening scenarios) was not confirmed.

## Queries used

- `rg "rentedHivesForField|pollinationFactor|pollinationSensitivity|contractBloomSpray" src/farmbench`
- `rg "yearsToBearing|bearingAgeYears" src/farmbench`
- `rg "beekeeperHit|beekeeperFallout" src/farmbench/engine/bees.ts`

## Evidence summary

| Claim | Evidence |
|---|---|
| Placement is field-attributed and not caller-inflatable | source-verified `bees.ts:805-831` |
| Breach docks fee, not grade | source-verified `bees.ts:1644-1662` vs `crop-completion-harvest.ts:1198-1217` |
| Perennial bearing > horizon | source-verified `perennial-blocks.ts:93-162` |
| Settlement once-only | source-verified `bees.ts:1650-1667` |
