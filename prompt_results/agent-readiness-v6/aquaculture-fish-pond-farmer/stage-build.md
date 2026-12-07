# Stage 2: Build

`build_fish_pond fieldId=... acres=...` on an owned, unoccupied field.

Setup: seed 42, current ruleset, "standard diversified farm", 365 days. Runtime not re-probed.

## Evidence matrix

| Field | Value |
| --- | --- |
| Public tool/action | `build_fish_pond`. |
| Schema | requires `fieldId`, `acres`. |
| Registration/availability | `crop-animal-expansion.ts:476`, phase `M/A/E`, no prerequisite. |
| Handler | `buildFishPond` (`animal-enterprises.ts:1118`). |
| Engine mutation | creates `FishPondState` and a structure; debits cash. |
| Scheduler/Night caller | structure/storage systems. |
| Persisted state/invariants | `extendedSystems.aquaculture.ponds`; `assertExpansionState` validates acres/cap/growth (`invariants-extra.ts:225-233`). |
| Observation/alert | notices. |
| Ledger/NAV | capital `400000` c/acre (`animal-enterprises.ts:52`); structure enters NAV. |
| Source symbol | `src/farmbench/engine/animal-enterprises.ts#buildFishPond` (1118). |
| Evidence class | source-verified. |

## Trace

1. Tool/schema: fieldId + acres.
2. Registration: single.
3. Availability: always in work phases; no aquaculture domain prerequisite.
4. Handler: field must exist; parcel tenure must be `owned` (`FIELD_NOT_OWNED`, enabling `buy_land`) (`1131-1142`); field must be free; acres must equal full field acreage (`1154-1167`).
5. Engine mutation: pond + structure + cash.
6. Night: structures depreciate in the structure-wear Night pass.
7. Invariants: expansion state validated.
8. Observation: enabling tool `stock_fish_pond` on success (`497`).
9. Ledger: cash debit once.
10. Evidence: source-verified.

The advertised "owned, unoccupied field" condition matches the handler: a lease does not qualify.

## Verdict

Fully functional in source. Runtime not re-probed.
