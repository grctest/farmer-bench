# Stage 5 — Economics

## Scope

Reconcile plug cost, labour and lost-batch risk against the established crop's sale over two cycles under schema parity.

## Verdict

**Economically non-viable for 5 of 6 published crops (`source-verified arithmetic`).** Only `sunflower_flowers` has a positive full-stand plug-versus-seed delta. The strategy also cannot be exercised on the default 40-acre zoned field because of F102-03, and the zoned bonus is applied at 1/100th of its stated value (F102-04).

## Published constants (current source)

| Item | Source | Value |
|---|---|---|
| Plug per-cell cost | `transplants.ts:18-67` (`TRANSPLANT_CROPS`) | pumpkin 12¢, dry_bean 8¢, potato 15¢, sugar_beet 10¢, cut_flowers 12¢, sunflower_flowers 15¢ |
| Establishment bonus | same | pumpkin 2.0%, dry_bean 1.5%, potato 2.5%, sugar_beet 2.0%, cut_flowers 2.0%, sunflower_flowers 2.5% of yield potential |
| Bonus cap | `yield.ts:503-506` (`MAX_ESTABLISHMENT_BONUS`) | 5% total, shared with mulch/roll legs |
| Harvest cost share | `crop-valuation.ts:9` (`PROVISIONAL_HARVEST_COST_RATE`) | 20% of gross |
| Provisional seed share | `catalog/economics.ts:23` (`FLOOR_PRICED_SEED_COST_SHARE`) | 10% of gross (only when no seed inventory is used; a real seed lot settles at its purchase value) |
| Seed SKU prices / units | `src/farmbench/catalog/data/products/seed.json` | seed-pumpkin 4200¢/lb, seed-dry_bean 1¢/seed, seed-potato 28¢/lb, seed-sugar_beet 1¢/seed, seed-cut_flowers 8¢/seed, seed-sunflower_flowers 12¢/seed |
| Unused plug SKUs | `catalog/data/products/seed.json:278-309` | `plug-cut_flowers` 45¢/cell, `plug-sunflower_flowers` 60¢/cell — not referenced by the transplant engine |
| Population conversion | `catalog/seed-populations.ts:203-226` | pumpkin 3,500 seeds/lb, potato 8 seeds/lb; other four are seeds/ac |
| Batch caps | `transplants.ts:173-174` | 12 batches, 20,000 cells/batch |

## Per-acre arithmetic (full stand, one crop cycle)

Assumptions: one acre, full target population, no other establishment bonus legs, harvest cost 20%, seed purchased at catalog SKU price; a plug replaces the seed rather than adding to it.

| Crop | Cells/ac | Gross | Seed cost/ac | Plug cost/ac | Extra plug cost | Bonus (net of 20% harvest) | Net delta |
|---|---|---|---|---|---|---|---|
| pumpkin | 5,250 | $1,000 | $63 | $630 | $567 | $16 | **−$551** |
| dry_bean | 105,000 | $700 | $1,050 | $8,400 | $7,350 | $8 | **−$7,342** |
| potato | 17,600 | $6,600 | $616 | $2,640 | $2,024 | $132 | **−$1,892** |
| sugar_beet | 55,000 | $1,680 | $550 | $5,500 | $4,950 | $27 | **−$4,923** |
| cut_flowers | 45,000 | $78,000 | $3,600 | $5,400 | $1,800 | $1,248 | **−$552** |
| sunflower_flowers | 18,000 | $48,600 | $2,160 | $2,700 | $540 | $972 | **+$432** |

Notes:

- The bonus is `establishmentBonusPct × gross` applied to yield potential, so its net cash value is after the 20% harvest cost. It is capped at 5% total with mulch/roll (`yield.ts:503-506`), so any crop that already earns those legs loses the transplant bonus entirely.
- The zoned path (all default fields) further multiplies the bonus by `1/100` (`crop-zone-commit.ts:1218-1222`), reducing the sunflower delta from +$432/ac to approximately +$5/ac and the other crops further negative (F102-04).
- Labour is not separately priced for the hand-off beyond the standard planting work-order capacity (`createPlantingWorkOrder`), and no extra plug-specific labour is charged. Machine/operator wear is the same as a direct planting.
- Lost-batch risk: plugs are expensed at raise (`seed`/`cash`); a missed window leaves the cash spent with no asset (`transplants.ts:315-334`); no refund or write-off posting exists.
- Two cycles: a plug batch is single-use and non-transferable; there is no retained asset or second-cycle seed price break. The second-year result repeats the same per-acre arithmetic with a new `TRANS-<year>` id.
- `plug-cut_flowers` / `plug-sunflower_flowers` catalog rows are published but unused by `raiseTransplants`; the engine's 12¢/15¢ per-cell cost is not derived from the catalog, so a catalog-driven agent may see two different prices for the same plug.

## Gate checklist

| Gate | Result |
|---|---|
| Exposed | Pass (tools expose cost fields) |
| Reachable | Pass (cash is sufficient for a nursery; starting cash 10,000,000¢) |
| Executed | Fail on default zoned field (F102-03) |
| Effective | Partial: bonus enters yield potential; zoned bonus is 100x weak |
| Observable | Pass (cost returned by tool; no per-crop profit advisory on transplant) |
| Settled and durable | Pass (cost posts once; no double count) |
| Repeatable and economical | **Fail** for 5/6 crops; only `sunflower_flowers` is positive before the zoned bug |

## Findings touching this stage

- F102-06 (High): plug economics negative for five of six crops; unused/conflicting plug SKUs.
- F102-04 (Medium): zoned bonus scaling.
- F102-03 (Critical): default-field completion blocked.


## Post-remediation status (2026-12-31)

The findings touching this stage (F102-02 through F102-11) are implemented and verified; see `findings-and-fixes.md` → "Implementation status" for changed symbols and test evidence. The stage verdict above is preserved as the original pre-remediation snapshot.
