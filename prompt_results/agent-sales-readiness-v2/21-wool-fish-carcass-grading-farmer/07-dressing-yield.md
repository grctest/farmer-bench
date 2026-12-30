# 07 — Dressing yield

Under `--seed 1`, compare lots with different yields; the price gap must be real.

## Source trace (`source-verified`)

- [`MEAT_DRESSING_SHARE`](/workspace/farmer-bench/src/farmbench/engine/livestock-processing.ts:50): broiler 0.72, layer 0.70, feedlot 0.62, swine 0.74, sheep 0.50, dairy_cow 0.55, beef_cow_calf 0.60.
- [`dressingShareFor`](/workspace/farmer-bench/src/farmbench/engine/livestock-processing.ts:79) returns the published share, 1 for a non-meat species.
- [`carcassWeightLb`](/workspace/farmer-bench/src/farmbench/engine/livestock-processing.ts:61) converts live kg → lb × share.
- Live consumers:
  - [`livestockProductLotAmounts`](/workspace/farmer-bench/src/farmbench/engine/animal-enterprises.ts:202) — `quantity = headCount × carcassWeightLb`, then `valueCents = base × quantity × gradeMultiplier`.
  - [`animal-care.ts:1440`](/workspace/farmer-bench/src/farmbench/tools/registry/animal-care.ts:1440) (`process_livestock`) passes `dressingShareFor(herd.speciesId)` for every meat lot.
  - [`markets.ts:2185`](/workspace/farmer-bench/src/farmbench/tools/registry/markets.ts:2185) (`send_to_processing`) uses the same helper for `graded-carcass`, `pork`, `meat-chicken`.
- **Sheep exception:** `send_to_processing` handles `species === 'sheep'` in a separate branch at [`markets.ts:2194`](/workspace/farmer-bench/src/farmbench/tools/registry/markets.ts:2194): `payoutPerHead = Math.round(20000 × gradeMultiplier(sheepGrade))`, `payoutBasis = "lamb cull value per head (B)"`. It does **not** apply the 50% dressing share or the catalog `lamb` price.

## Seed-1 probe results (`runtime-probed`)

`process_livestock` with 5 head at different live weights:

| Species / live weight | Dressed quantity | Grade | Lot value |
|---|---|---|---|
| sheep 60 kg | 331 lb (≈5 × 60 × 2.2046 × 0.50) | A | 59,580c |
| sheep 100 kg | 551 lb (≈5 × 100 × 2.2046 × 0.50) | A | 99,180c |
| swine 100 kg | 816 lb (≈5 × 100 × 2.2046 × 0.74) | B | 55,080c |

The 60 → 100 kg live-weight gap produced 331 → 551 lb and 59,580 → 99,180c, a real price gap.

`send_to_processing` on the same sheep species:

- 5 sheep: `payoutBasis: "lamb cull value per head (B)"`, `basePayoutCents: 90,000` (5 × 20,000 × 0.9), `carcassGrade: "B"`, `gradeMultiplier: 0.9`, `payoutCents: 91,171` with welfare/standing. No dressing-share or live-weight term appears.
- 5 swine at 100 kg: `payoutBasis: "pork at 74% dressing per head (B)"`, `basePayoutCents: 55,620` — consistent with `process_livestock`'s 816 lb pork lot.

## Verdict

**Dressing yield is real in `process_livestock` and the swine/broiler/feedlot processor path.** The sheep processor branch bypasses it entirely and settles a flat 20,000c/head cull value, so the same flock prices differently by outlet. The dressing shares are also not exposed in observation or any read tool, so an agent cannot quote a carcass before committing head.

Evidence class: `source-verified` + `runtime-probed` (fixed seed `1`).
