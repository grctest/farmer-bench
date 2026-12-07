# Verification

## Fixed evidence setup

- Seed: 42 (audit brief; prompt suggests `--seed 1`).
- Ruleset: current repository.
- Opening scenario: "standard diversified farm".
- Horizon: 365 days.
- Nothing was executed. No dispatcher probe, harness or model provider.

## Verified (source-verified)

- Haircut applied on deferred-pay settlement (`marketing-contracts.ts:839-869`); constants at `148`, `156`, `163`.
- `buyer_default:` has no writer (`rg "buyer_default:"` -> definition `152` and reader `183`/`837` only).
- Blacklist is appended only in the gated buyer-default branch (`941-945`); consumers `479-491`, `buyer-standing.ts:140`.
- `recordDefaultReputation` is called on shortfall and on the unreachable buyer branch (`999`, `1364`; `reputation.ts:266-278`).
- `appeal_contract_default` exists, requires blacklist and evidence, charges 25,000c, restores on grant (`market-channels.ts:218-382`).
- `file_force_majeure` is not registered; `fileForceMajeureRecord` has no caller (`rg fileForceMajeureRecord|file_force_majeure` -> 1 hit, a string at `market-channels.ts:253`).
- `SAFETY_INSPECTION_DONE` / `safety_inspection_done:` have no writer.

## Not verified

- Any full-season outcome or probe comparison (harness not run).

## Queries used

`rg` scoped to `src/farmbench`: `settleDueCollections|buyerDefaultKey|recordDefaultReputation|BUYER_DEFAULT_HAIRCUT_PCT|BUYER_DEFAULT_COLLECTION_DELAY_DAYS|BUYER_DEFAULT_COLLECTION_RECOVERY_PCT`; `blacklistedBuyers`; `buyer_default:`; `fileForceMajeureRecord|file_force_majeure`; `SAFETY_INSPECTION|safety_inspection`; `blacklist|BUYER_DEFAULT|forceMajeure|counterpartyStanding|reputation` in `observe*.ts`.

## Evidence-class summary

| Class | Count |
|---|---|
| source-verified | all material claims |
| committed-artifact | 0 |
| runtime-probed | 0 |
| historical | 0 |
