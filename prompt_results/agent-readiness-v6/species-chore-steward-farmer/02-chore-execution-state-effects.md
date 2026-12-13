# Stages 3-4: Chore execution and state effects

## Stage 3 - Chore execution

| Gate | Result | Evidence | Symbol |
| --- | --- | --- | --- |
| Exposed | Pass | source-verified | `perform_species_chore` phase `M/A/E`, `src/farmbench/tools/registry/species-husbandry.ts`.
| Schema parity | Pass | source-verified | `choreId`/`chore` accepted by `stringArgAny`; `REQUIRED_TOOL_ARGS.perform_species_chore = [['choreId','chore']]` in `src/farmbench/tools/registry.ts` |
| Reachable | Pass | source-verified | species kind gate then `SPECIES_CHORES[choreId].species` gate; cash gate `state.finance.cashCents < profile.costCents` |
| Executed | Pass | source-verified | `performSpeciesChore` in `src/farmbench/engine/species-husbandry.ts` |
| Effective | Partial | source-verified | each chore mutates real state (see Stage 4), but interval discipline is not enforced (SC-03) and brooder/litter effects are mis-scaled (SC-01/SC-02) |
| Recoverable | Pass | source-verified | `UNKNOWN_TASK`, `UNKNOWN_HERD`, `WRONG_SPECIES`, `INSUFFICIENT_FUNDS`, `PRECONDITION_FAILED`, `WITHDRAWAL_BLOCKED`, `INSUFFICIENT_PRODUCTION`, `OPERATOR_NOT_QUALIFIED` |

Chore table (`SPECIES_CHORES`): `check_brooder` 900c/7d/+1, `manage_litter`
1400c/14d/+2, `collect_eggs` 700c/1d/0, `hoof_check` 1600c/60d/+2,
`parasite_check` 1800c/45d/+3, `walk_guardian_dogs` 800c/7d/+1,
`repair_yard` 12000c/30d, `water_yard` 400c/1d, `mortality_pickup`
1200c/7d.

Phase locks are the registry's `M/A/E`. Labour and cash post directly:
`postLedgerEntry` debits `labor` and credits `cash`, then
`finance.cashCents` is recomputed from the ledger.

Duplicate guard: only the same chore in the same day **and** phase is
rejected (`PRECONDITION_FAILED`); `collect_eggs` alone has a same-day guard.
The published `intervalDays` never refuses a call (SC-03).

## Stage 4 - State effects

| Effect | Persisted | Live consumer | Evidence |
| --- | --- | --- | --- |
| Litter condition | `speciesDetail.litterConditionPct` (+20 per chore) | `advanceSpeciesChoresNight` decays 2/night and applies health penalty below 40; floor-egg aging reads litter | source-verified |
| Brooder temperature | `speciesDetail.brooderTempC` | `advanceSpeciesChoresNight` expires it after 7 days and penalizes out-of-band temps | source-verified |
| Egg units | inventory lot `EGG-CHORE-<herd>-<year>-<day>` with grade, origin, storageQuality and `valueCents = dozens * EGG_CENTS_PER_DOZEN` | `sell_product product=eggs`, egg cold-chain Night pass, contaminated-lot refusal | source-verified |
| Care stamps | `hoof_check` -> `foot_trim`; `parasite_check` -> `deworm`; `manage_litter` -> `bedding`; `water_yard` -> `water` via `recordCareTask` | `careStatus`/`herdIsNeglected` in `src/farmbench/engine/care.ts`; `guardianWalkReduction` reads the water stamp | source-verified |
| Health | `healthPct + profile.healthDelta` capped at 100 | welfare, sale gate, mortality | source-verified |
| Guardian walk | `speciesDetail.lastGuardianWalk*` and `predation.guardianWalk*` | `guardianWalkReduction` -> `assignedGuardianReduction` | source-verified |

### SC-01 detail: brooder band

`check_brooder` writes
`brooderTempC = Math.max(20, 33 - Math.min(10, daysSinceBirth ?? 0))`.
For `daysSinceBirth > 10` this is 23 or 20, below `BROODER_TEMP_MIN_C = 24`.
`advanceSpeciesChoresNight` then applies `BROODER_HEALTH_PENALTY = 1` per
night for every night until the 7-day expiry. A purchased layer starts at
point of lay (`daysSinceBirth = SPECIES_GROWTH_CURVES.layer.daysToMarket = 126`),
so the very first paid brooder check guarantees a week of nightly health loss.

### SC-02 detail: litter arithmetic

`manage_litter` adds 20 and Night removes `LITTER_DECAY_PER_NIGHT = 2`.
Between 14-day chores that is 28 removed, a net -8 per interval. Starting at
60: after five cycles the level is 20, below `LOW_LITTER_PCT = 40`, and the
Night applies `LOW_LITTER_HEALTH_PENALTY = 2` per night. No other writer of
`litterConditionPct` exists in `src/farmbench` (grep: only species-husbandry
and the invariant bound in `state/invariants-extra.ts`).

### Egg lot vs description

The tool description says `collect_eggs (counting only, no saleable lot)`,
but the handler appends a real `eggs` inventory lot with a settled grade and
cash value (SC-06). The lot is the richer behavior; the description is stale.
