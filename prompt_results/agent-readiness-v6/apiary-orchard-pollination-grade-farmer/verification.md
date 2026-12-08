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

## Enhancement pass

Re-verified against current source (read-only; no bash, no tests, no dispatcher):

- F106-01 confirmed: `perennial-blocks.ts:93,109,125,141,162` bearing ages,
  `:863-864` `NOT_BEARING`, `:370-373` establishment stamps the current year.
  No opening-scenario assignment of `perennialBlock` was found in `engine/state`.
- F106-02 confirmed: `apiary-gates.ts:144-175`, `apiary-quality.ts:1009-1026`,
  `bees.ts:1609-1626,1644-1648,1694-1726`, and the harvest factor at
  `crop-completion-harvest.ts:1198-1217` which never reads the breach.
- NEW-01 confirmed: `registry-apiary-contracts.ts:265-317` (cancel, no
  reversal), `:352-363,424-437` (guards no longer see the cancelled contract),
  `:438-440,490-509` (deposit posting), `bees.ts:1650-1657` (deposit netted at
  settlement), `invariants-livestock.ts:569-604` (no reversal record required).
  Same root cause as canonical F100-03.

Not re-verified: any runtime dispatch, ledger/NAV reconciliation or fixed-seed
outcome - runtime not re-probed.

Queries/reads: `perennial-blocks.ts` 80-179, 840-889; `apiary-gates.ts`
120-175; `apiary-quality.ts` 985-1044; `bees.ts` 1430-1499, 1555-1794;
`crop-completion-harvest.ts` 1170-1239; `registry-apiary-contracts.ts` 1-539;
`invariants-livestock.ts` 540-619; grep
`bloomOverlapDays|POLLINATION_BOOKING_FEE_SHARE|cancel_contract|perennialBlock`.

Evidence classes this pass: source-verified for every disposition;
committed-artifact 0; runtime-probed 0; historical 0.
