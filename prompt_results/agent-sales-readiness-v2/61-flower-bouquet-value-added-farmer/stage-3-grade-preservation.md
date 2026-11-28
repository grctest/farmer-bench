# Stage 3 — Grade preservation

**Stage verdict: works.** **Evidence: source-verified.**

Intent: `lat.md/flowers.md#Quality, storage, and postharvest` and `lat.md/enterprise-economics.md#Enterprise economics#Chains and sale paths`.

- Probe command: `bun src/farmbench/cli.ts run --seed 1`; fixed seed 1.
- Observed ledger delta: none obtained (Bun absent); no committed per-grade split exists for lens 61 — the 5,946c seed-3 proxy delta is **committed-artifact** and grade-agnostic.
- Source symbols inspected: `engine/flower-quality.ts#flowerHarvestGrade` (`:53-64`) stamps `florist_a/b/c/cull` from persisted stand health; `engine/flower-contract.ts#FLOWER_GRADES` (`:33-39`); `engine/grade-discounts.ts#GRADE_DISCOUNTS` (`:61-64`) charges 0 / 0.08 / 0.22 / 0.65; `engine/market-sale-paths.ts#qualityAdjustedPriceCents` (`:158-166`) and `#settledLotPriceCents` (`:205-290`, grade read from lot at `:208-211`, booked value capped at `:270-281`).

The flower grade ladder is real and monotone; a cull-input bouquet prices below a sound-input bouquet. The prompt's literal `florist_cull` key is the implemented `cull` key (F-06 in pack 63).
