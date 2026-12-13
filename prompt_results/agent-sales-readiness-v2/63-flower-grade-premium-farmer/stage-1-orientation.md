# Stage 1 - Orientation

Do `buildObservation` and lot reads expose each flower lot's stored grade, the published
grade haircuts, buyer standing and the sale terms before grading or selling?

- Probe command (intended): `bun run farmbench smoke --seed 1`, then `get_observation`,
  `get_inventory`, `get_market_standing`, `get_crop_guide {crop: "cut_flowers"}`.
- Fixed seed: `--seed 1`.
- Observed ledger delta: **not re-probed** (read-only path; source-only audit).

## Source symbols inspected

- `src/farmbench/tools/registry/observability.ts` - flower lot slice at :344-365
  (grade, vase life, turgor, damage, holding temp/RH, enabling tools), crop guide at
  :1814-1819.
- `src/farmbench/tools/registry/market-channels.ts#get_market_standing` :441-460.
- `src/farmbench/catalog/data/markets/markets.json` - `florist_direct`
  (`accepted_grades: florist_a/b/c`) and `flower_cull` (`accepted_grades: ["cull"]`).
- `src/farmbench/engine/grade-discounts.ts#GRADE_DISCOUNTS` :21-65.

## Verdict: works

- The flower lot slice exposes the persisted grade (snapshot first, stamped lot grade
  second), remaining/initial vase life, turgor, damage and cooler setpoints with enabling
  tools (`hold_flowers`, `get_storage_status`).
- `get_market_standing` exposes per-buyer `counterpartyStanding` and direct-channel sales,
  so the standing input to the price is readable before a sale.
- The channel's `accepted_grades` rows publish which florist grades each outlet takes.

Gap: the numeric haircut rates themselves are not surfaced in the observation or crop
guide - an agent sees the accepted grade names but must infer the rate from the returned
quote. Low impact because the sale response reports the settled grade and price.

Fix: add the published `GRADE_DISCOUNTS` rate to the flower lot readout or to the
`get_crop_guide` handling profile so the haircut is observable, not inferred.

Findings: F63-07 (crop-guide programme listing).
