# Stage 5 — Harvest (v4)

## Intended behavior

`prompts/06-honey-farmer.md` §3.5 require `manage_bees harvest`, `extraction`/`extraction_plan`, `grade`/`honey_grade`, `storage`/`dry_storage`, `forage`/`forage_report`, `standing`/`buyer_standing`, with `harvestCapacity`, `HONEY_EXTRACTION_KG_PER_WORKER_DAY`, `honeyGrade` and quality gates.

## Current state

**Works (source-verified, runtime not re-probed).** `src/farmbench/tools/livestock/registry-apiary-harvest.ts` mints a graded, chain-audited lot directly with `productId: 'honey_extracted'` (so the generic `collect` per-species pool never applies), applies grade to lot value and colony, and books extraction labour. `extraction {quantityKg}` posts a real charge (advisory without it). `storage` posts carryover `storageCostCents` when the oversupply helper produces one. Buyer standing is derived from settled contracts by default (`src/farmbench/engine/bees.ts#derivedApiaryBuyerStanding:230`).

**Broken/missing.** HF-8 (partial): `grade` and `forage` remain read-only advisories; `extraction` mutates only with `quantityKg`. HF-9: oversupply `discountCents` from `resolveHoneyOversupply` (`src/farmbench/engine/bees.ts:356`) is still advisory — not persisted on the lot or posted at sale. HF-10: `manageBeesStanding` still accepts caller counters that overwrite derived standing and change the sale cap/premium. HF-17: `src/farmbench/tools/livestock/registry-apiary-harvest.ts` already values the lot at a grade multiplier, and `src/farmbench/tools/livestock/registry-livestock-sales.ts#honeyQualityMultiplier:145`/`:334` applies the colony × lot grade again at sale (clamped floor 0.25), over-discounting processing honey and desynchronising revenue from lot book value.

## Fix

Mark `grade`/`forage` read-only or persist dated records; persist oversupply outcome on the lot and post at sale; remove the standing override; choose one owner of the grade multiplier (prefer valuing at base at harvest and applying `gradeMultiplier` once at sale, or sell at `lot.valueCents` and drop both honey multipliers). Add a test `revenueCents ≈ lot.valueCents`.

## Verdict

Harvest mints a real saleable lot; pricing and advisory seams remain the apiary's main quality gap.
