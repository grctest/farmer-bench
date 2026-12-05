# Stage 2 — Cheap establishment

All claims **source-verified**; runtime not re-probed.

## Evidence matrix

| Gate | Public tool / schema | Registration & availability | Handler → engine → Night | Observation | Ledger/NAV/invariant | Evidence | Verdict |
|---|---|---|---|---|---|---|---|
| Exposed | `order_input` (inputs registry), `plant_field` | `plant_field` required groups incl. seed units (`registry.ts:282-286`) | `placeInputOrder` (`input-market.ts:578`) with `seedOrderDepositCents:297`, `supplierOrderFill:128-156` (PARTIAL_FILL/STOCK_OUT codes) | Order result dueDay/eta (lat tool-catalog:39 next-morning delivery) | Cash/deposit postings in input-market path | source-verified (functions located; order handler body not line-read) | Pass |
| Reachable | Direct seeding: seed rates 45,000/18,000 seeds/ac in crop JSON; bands 30–80k / 12–35k (`seed-populations.ts:168-177`, `seedRateSeedsPerAcre:203-216`) | Planting windows Apr–May / May–Jun | Planting completion creates flower stand + cutting ledger (`crop-completion.ts:1065-1110`, see 92 stage 02) | Stand in field status | Seed inventory consumed at planting completion | source-verified | Pass |
| Effective | Skipping plugs: transplant bonus only 2–2.5% (`transplants.ts:50-65`) ⇒ direct-seed path loses ~2% potential, saves plug cost | `raise_transplants` optional | Establishment bonus folds into yield potential (`crop-completion.ts:1008-1010`) | — | Plug purchase avoided entirely on direct path | source-verified | Pass |
| Settled/durable | — | — | Invariant requires cut ledger on flower stands (`invariants.ts:1042-1078`) | — | — | source-verified | Pass |
| Observable/recoverable | Short fill: `PARTIAL_FILL` code distinguishes partial vs `STOCK_OUT` (`input-market.ts:153-155`) | — | Agent must re-order remainder — actionable | — | — | source-verified | Partial (partial-fill re-order is manual) |

## Trace

Checksum path for the shoestring persona is intact: order cheapest-by-acre seed (sunflower_flowers on source arithmetic, though the quote surface shows per-seed prices), wait for delivery, direct-seed in window, skip nursery entirely. Deposit and partial-fill semantics exist in `input-market.ts`; the exact cash posting of the deposit leg was not line-read (labeled source-partial in verification.md).

Findings: M93-05 (discovery only).
