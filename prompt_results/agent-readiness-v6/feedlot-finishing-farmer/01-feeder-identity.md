# Stage 1 - Feeder identity

Bought-in feeders must receive a valid age and opening weight from the purchase contract and the published growth curve, never from a caller flag, and must fit the feedlot housing cap.

## Trace

- **Exposed.** `buy_livestock` is one registry entry in `src/farmbench/tools/livestock/livestock.ts` that delegates to `buyLivestock`. The exported schema accepts `speciesId`/`species`, `head`/`headCount`, `housing`, `housingId`, `facilityId`, `daysBred` and the replacement aliases.
- **Reachable.** `buyLivestock` canonicalises the species id, requires a positive safe-integer head, applies `HERD_MIN_CAPACITY_CAPS` (feedlot has no extra floor, so 1 head), and checks the species cap (feedlot 60 via `HERD_CAPACITY_CAPS`) before any cash moves.
- **Executed.** For `feedlot`, `purchaseWeightKg = FEEDLOT_PURCHASE_WEIGHT_KG` (380) and `feedlotPurchaseAgeDays = max(WEAN_MIN_AGE_DAYS['feedlot'] (180), ageFromWeightDays('feedlot', 380))`. On the published curve 380 kg is reached well before day 180, so the placement age is 180 days. `bred` is hard-coded `false`; `daysBred` is reported as ignored unless supplied, and even then cannot set a breeding record.
- **Effective.** A fresh herd persists `avgWeightKg: 380`, `daysSinceBirth: 180`, `healthPct: 100`, starter feed/water reserves, and a purchase movement row. An existing herd gains head and only receives `avgWeightKg` when it had none, so a second purchase cannot reset a finished pen to placement weight.
- **Observable.** Success returns the persisted herd object; failure returns `BATCH_BELOW_MINIMUM`, `HOUSING_CAP_EXCEEDED`, `INSUFFICIENT_FUNDS` (with `enablingTool: borrow_operating_line`), `UNKNOWN_SPECIES` or `VALIDATION_ERROR`.
- **Settled.** One ledger entry debits `livestock` (120,000 cents/head catalog price) and `inventory` (starter feed) and credits `cash`; `herd.valueCents` equals the animal cost.

## Evidence matrix

| Gate | Public tool/action | Handler | Engine mutation | Persisted state | Ledger/NAV | Symbol | Evidence class |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Exposed | `buy_livestock` | `buyLivestock` | herd creation | `livestock[]` | - | [[src/farmbench/tools/livestock/registry-livestock-sales.ts#buyLivestock]] | source-verified |
| Weight/age | `buy_livestock` | `buyLivestock` | curve lookup | `avgWeightKg`, `daysSinceBirth` | - | [[src/farmbench/engine/livestock-growth.ts#FEEDLOT_PURCHASE_WEIGHT_KG]], [[src/farmbench/engine/livestock-growth.ts#ageFromWeightDays]] | source-verified |
| Cap | `buy_livestock` | `buyLivestock` | head cap check | - | - | [[src/farmbench/tools/livestock/registry-livestock-sales.ts#HERD_CAPACITY_CAPS]] | source-verified |
| Settlement | `buy_livestock` | `buyLivestock` | `postLedgerEntry` | `valueCents`, reserves | livestock/inventory debit, cash credit | [[src/farmbench/engine/ledger.ts#postLedgerEntry]] | source-verified |

## Result

**Fully functional.** Feeder identity is state-derived and the caller cannot inject an age, weight or bred flag. Runtime purchase outcomes were not re-probed.
