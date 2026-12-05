# 05 — Economics (two cycles, schema parity)

Stage question: reconcile plug cost, labour and lost-batch risk against the
established crop's sale over two cycles under schema parity. **Not proven
either way from source; bounds below are source-derived arithmetic.**

## Cost side (source-verified)

- Raise: `cells × costPerCellCents` (dry_bean 8c, sugar_beet 10c, pumpkin/cut
  flowers 12c, potato/sunflower_flowers 15c), posted debit `seed` / credit
  `cash` at raising (`transplants.ts:221-256`). Labour is the normal planting
  work order's (bound machine/operator, scheduler-priced) — no separate
  nursery labour line exists in source.
- Planting: direct seed cost is 0 (`seedCostCents:0`, stage 02) — the prepaid
  plug cost *replaces* the seed charge, it does not add to it.
- Full-population cells needed per acre = crop target seeds/acre
  (`seedRateSeedsPerAcre`, consumed at `registry-work-order-planting.ts:831-859`);
  undersized batches scale `populationFactor` linearly below target.

## Benefit side (source-verified)

- Establishment bonus = profile `establishmentBonusPct` (1.5–2.5%) × health ×
  weather(0.9–1), max-merged into `transplantBonusPct`, then folded through
  `establishmentBonusPct()` capped at 5% overall (`yield.ts:495-515`;
  `crop-completion.ts:963-967,1010`). At best: +2.5% yield potential on the
  established stand for a full-size healthy batch.
- Health <100% cuts population proportionally (`crop-completion.ts:896-901`);
  expiry before planting loses the entire prepaid cost with no refund path
  (stage 04).

## Schema parity

`raise_transplants`/`plant_transplants` are ordinary generated-schema tools
(M/A/E, orders 153/154); handlers read `cropId/crop_id/crop`, `fieldId/field_id`,
`cells`, `batchId` via alias helpers (`crop-animal-expansion.ts:850-892`).
No hand-written schema narrows them (registry fallback, `registry.ts:584-638`).
Parity of admitted keys beyond those reads rests on committed schema tests,
not re-probed here — same limitation as audits 100/101.

## Two-cycle reading (honest bound)

Cycle economics per acre ≈ `bonus% × cropValue − (cells/acre × costPerCell − directSeedCostSaved) − expectedLoss(expired/diseased fraction)`.
With bonus ≤2.5%, transplanting only pays where (a) direct seed is expensive
relative to cells, (b) establishment gain is worth ≥2.5% on a high-value crop,
or (c) season extension from a head start (ready plugs planted at window open)
— (c) is real in the model only as planting-date fitness, not as extra days
in the ground (`applyPlantCompletion` prices planting day from the work
order, `crop-completion.ts:1063-1076`). A second identical cycle is
mechanically supported (batches are per-raise, fields free after harvest);
no runtime profitability is claimed.
