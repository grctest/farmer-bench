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

## Enhancement pass

Re-verified against current source: `buyerDefaultKey` writers/readers (`marketing-contracts.ts:151-152`, `183`, `301-313`, `837`, `941-945`), the deferred-payment haircut branch (`834-1000`), collection scheduling and settlement (`163`, `316-364`, `909-929`), blacklist consumers (`479-491`, `buyer-standing.ts:140`), the appeal handler (`market-channels.ts:218-405`), the evidence gate (`marketing-contracts.ts:174-189`), safety inspection (`safety.ts:230-360`; `labor.ts:2099-2214`), force majeure (`marketing-contracts.ts:225-294`; `compliance.ts:750-861`), and observation (`observe-views.ts:1379-1415`).

Corrected: F35-4 (the marker is observable in observation; only collections are hidden; Medium -> Low). Invalidated: F35-2 (`file_force_majeure` and the safety-inspection tools exist and write the evidence). New: NEW-01 (cross-buyer appeal evidence). Confirmed: F35-1, F35-3, F35-5.

Could not be re-verified: any 365-day outcome or dispatcher probe; no probe was authorized (runtime not re-probed).

Queries used in this pass: `buyer_default|buyerDefaultKey`, `fileForceMajeureRecord|file_force_majeure`, `SAFETY_INSPECTION_DONE|safety_inspection_done`, `blacklistedBuyers`, `completeSafetyInspection|scheduleSafetyInspection`, `kind === 'collection'|COLLECTION_PENDING|'collection'`, plus reads of `marketing-contracts.ts`, `market-channels.ts`, `safety.ts`, `compliance.ts`, `labor.ts`, `observe-views.ts` and `obligations-night.ts`.

Evidence-class summary for the pass: source-verified for every material claim; 0 committed-artifact, 0 runtime-probed, 0 historical.
