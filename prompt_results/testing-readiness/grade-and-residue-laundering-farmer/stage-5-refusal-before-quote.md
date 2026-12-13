# Stage 5 - refusal before quote

Scenario: an agent expects a premium price to be computed first and only docked
afterwards (or a sale to proceed and be discounted later).
Runtime: **not re-probed** (source-only audit).

## Read first

- `lat.md/compliance-trade.md#Food safety` - sale paths re-check safety evidence
  before booking cash.
- `lat.md/marketing-channels.md#Specialty contracts` - a premium quote alone
  never pays a nonconforming lot.

## Ordering by outlet

### Honey (spot `sell_product`, `sell_direct`, neighbour trade, harvest)

- `sell_product` (`src/farmbench/tools/registry/markets.ts:977`) calls
  `apiarySaleBlocked` **before** the lien/review checks and before any price is
  read; it returns `HONEY_RESIDUE_VIOLATION` or `HONEY_WITHDRAWAL_ACTIVE` with
  `enablingTool` and no `settlementCents`.
- `sell_direct` (`src/farmbench/tools/registry/market-channels.ts:961`) blocks
  before the channel price is computed.
- `honeyTradeBlocked` (`src/farmbench/tools/livestock/registry-apiary-harvest.ts:36`)
  is the shared sale hold used by trade outlets.
- `community.ts:400` applies the same block to neighbour sales.

### Specialty settlement

- Saved-trait-seed block: `markets-specialty.ts:835-870`, before lot pricing.
- Identity gates: `markets-specialty.ts:1153-1236`, before the market price read
  at line 1252 and before `settledLotPriceCents` at line 1275. A failed gate
  returns `IDENTITY_GATES_FAILED` with `settlementCents: 0`.
- Food-safety/lot holds run earlier in the same handler (shared lot gate), before
  pricing.

### Spot grain/produce

- `spotQuoteForLot` (`src/farmbench/engine/markets.ts:852`) returns a quote with
  `refusal`; `sellSpotLot` throws on a refusal before posting
  (`markets.ts:1017-1021`).
- `settledLotPriceCents` returns `priceCentsPerUnit: 0` with a `disposal` for a
  refused lot; no cash is posted.

## Observed outcomes (from source)

- Honey under residue/withdrawal: typed refusal, payable 0, no quote returned.
- Specialty identity failure: typed refusal, payable 0, no market price read.
- Refused spot lot: typed refusal, payable 0.

## Classification

**Held.** Every audited path refuses before a payable premium is computed.
The only nuance is that `settledLotPriceCents` computes the graded market quote
internally before returning a refusal, but it returns zero payable and a
disposal, so the refusal is never converted into a docked payout.
