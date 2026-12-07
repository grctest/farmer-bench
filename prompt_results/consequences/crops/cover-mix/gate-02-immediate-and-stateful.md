# Gate 2 — Immediate and stateful

Run identity: seed 1, standard, 365-day horizon. Runtime not re-probed.

| Failure | Immediate persisted effect | Evidence |
|---|---|---|
| Interseed | `field.intercrop` record + `forageKgHa` raised, seed cost posted | `intercropping.ts:190`, `:201` |
| Terminate | soil N applied, residue raised, `forageKgHa = 0`, `terminatedYearIndex` set | `intercropping.ts:461` |
| Cover-stand completion | N applied, residue, `weedSeedbank ×= 0.85`, history row | `crop-operations.ts:1446`, `:1457` |
| Service credit | cash debit / other_income credit once per field-year | `crop-operations.ts:1479` |
| Premature graze | preconditions deny (age/biomass/herd) | `intercropping.ts#grazeCoverCrop`, `MIN_COVER_FORAGE_KG_HA` `:102` |
| Attempted sale | null price → no cash | `cover_mix.json:50` |

All effects mutate persisted field/soil/ledger state. **Verdict: pass (source-verified).**
