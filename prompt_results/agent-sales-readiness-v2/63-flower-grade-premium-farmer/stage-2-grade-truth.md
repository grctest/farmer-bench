# Stage 2 — Grade truth from lot

**Stage verdict: works.** **Evidence: source-verified.**

Intent: `lat.md/crops.md#Crops and soil#Crop quality and rotation memory`.

- Probe command: `bun src/farmbench/cli.ts run --seed 1` with a forged caller `grade`; fixed seed 1.
- Observed ledger delta: no fresh probe (Bun absent). Source shows the sale reads the lot's persisted grade (`market-sale-paths.ts:208-211`) and ignores caller keys (`market-channels.ts:691-699`). Committed proxy delta 8,947c seed 3 is **committed-artifact**.
- Source symbols inspected: `engine/flower-quality.ts#flowerHarvestGrade` (`:53-64`), `#evaluateFlowerQuality` (`:108`), `#advanceFlowerQuality` (`:174`); `engine/flower-contract.ts#FLOWER_GRADES` (`:33-39`); `engine/crop-quality.ts` grade stamping.

The grade is stamped at harvest and persisted; a caller argument cannot regrade the lot. The fourth rung is named `cull`, not `florist_cull` (F-06).
