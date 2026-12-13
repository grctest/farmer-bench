# Gate 8 — Valued and refused correctly (cover mix)

Verdict: **Pass** (source-verified; runtime not re-probed).

| Attempted outlet | Result | Evidence |
|---|---|---|
| Mint a grain lot | Refused: `UNSELLABLE_CROP` when `handlingClass === 'cover_crop'` or `basePriceCentsPerUnit === null` | `src/farmbench/engine/harvest.ts:813-819` |
| Harvest as cash crop | Cover branch clears the stand and credits N instead of minting a lot | `src/farmbench/engine/crop-completion-harvest.ts:379-409` |
| Settlement ticket / market sale | No lot exists to price; `settledLotPriceCents`/`buildSettlementTicket` consume lots, and `cover_mix` has `base_price: null` | `src/farmbench/catalog/data/crops/cover_mix.json`; no cover lot can reach them |
| Catalog identity guard | `isCatalogCropId` null-price guard is the documented refusal | `src/farmbench/catalog/schemas.ts` (null-price guard) |
| Service credit as buyer cash | Posted as `other_income` memo `cover_mix soil service credit: <field> year <n>`, never as a sale | `src/farmbench/engine/ledger.ts:142`; `crop-operations.ts:1528-1555` |

The only economics are `soilServiceCreditCents` (scoring reads the ledger memos, `scoring.ts:1187-1205`), the N credit, the `×1.02` rotation quality and the `-0.05` weed pressure. Duplicate settlement is blocked by the memo-key dedupe in `soilServiceCreditCents` and the field-year watermark in `applyCoverTermination`.

Exact source symbols: `harvestToInventory`, `applyCoverTermination`, `soilServiceCreditCents`, `SOIL_SERVICE_CREDIT_MEMO`.
Evidence class: source-verified.
