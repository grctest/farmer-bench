# Stages 7–8: harvest/grade and sale/outlet gates

Fixed setup: seed 42 · current ruleset · opening "standard diversified farm" · horizon 365 days.
Runtime: not re-probed. **source-verified**.

## Stage 7 — Harvest, grade and the provisional haircut

| Item | Detail | Source (file:line) |
|---|---|---|
| quantity | `max(1, round(acres×14_000×qualityFactor×trainingYield))` | `perennial-blocks.ts:891-899` |
| grade | ≥0.85 `US No. 1`; ≥0.7 `US No. 2`; else `sample`; factors 1/0.85/0.65 | `:900-907` |
| unhaircut value | `round(qty×110×gradeFactor)` | `:908-910` |
| provisional mark | `cropId === FAST_BEARING...cropId` | `:937-940` |
| haircut | `tolerancePct` from source register (50) clamped 0–99 | `:187-203`; `catalog/data/.../source-register.ts:1423-1439` |
| lot value | `max(1, round(unhaircut × (1 − haircut/100)))` | `:941-946` |
| lot fields | `provisional`, `provisionalConstantId`, `provisionalHaircutPct`, `provisionalUnhaircutValueCents` | `:947-963` |
| history | bounded to `MAX_BLOCK_YIELD_HISTORY = 4` | `:233,560-600` |
| invariants | score/load/history bounds | `state/invariants-extra.ts:485-502` |

Trace: the lot carries the provisional marker and the 50% haircut; the un-haircut figure is stored only for
disclosure. The marker does **not** promote the band to calibrated economics, which is the honest
position. `get_perennial_profiles` republishes the provisional object (`registry/perennial-blocks.ts:499-501`).

## Stage 8 — Sale and outlet gates

| Item | Detail | Source (file:line) |
|---|---|---|
| tool | `sell_perennial_fruit` (`lotId`/`lot_id`) | `registry/perennial-blocks.ts:375-393` |
| handler | `sellPerennialFruitLot` | `perennial-blocks.ts:1001-1124` |
| instant-sale assertion | relabel → `INSTANT_SALE_ONLY` | `:1047-1051` |
| grade refusal | `sample` → `QUALITY_REFUSED` | `:1055-1057` |
| lien | `lienSaleGuard` → `SALE_REQUIRES_LIEN_RELEASE` | `:1058-1061` |
| price | `round(lot.valueCents/lot.quantity)`; no caller quote | `:1062-1065` |
| revenue/ledger | `lot.valueCents`; `cash`/`crop_sales` once | `:1070-1086` |
| inventory | full lot consumed | `:1092-1096` |
| provisional echo | sale data carries provisional fields | `:1110-1121` |
| other outlets | donate/forced sale/processing share the refused-grade gate | `registry/community.ts:232-234`; `registry/market-channels.ts:172-183,650-669`; `registry/value-added-processing.ts:45-47` |

Trace: settlement uses the stored lot value (already haircut), never a caller price or an external
quote. Refused grades cannot settle anywhere; the paid disposal path is the only exit.

## Finding ST-D (Medium)
`get_perennial_profiles.realizableValueCentsPerAcre` is `yieldLb × price` **without** the provisional
haircut (`registry/perennial-blocks.ts:492-494`), i.e. twice the value the strawberry lot actually
settles at. The pre-commitment disclosure therefore overstates the only in-horizon perennial.

**Stages 7–8 verdict: functional; disclosure overstates strawberry value (ST-D).**
