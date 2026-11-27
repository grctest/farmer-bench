# Stage 4 — Drying recovery

Drying is the strongest working half of this lens. The engine helper, the dispatcher tool, the cash posting and the inventory write-back all form a live chain; the limitation is that `grainGradeAfterDrying` only regrades wet grain, not storage-aged grain.

## What works

- `grainGradeAfterDrying(grade, moisturePct)` (`crop-quality.ts:834-843`) maps `high moisture` → US No. 2 (≤15%) or US No. 3 (≤18%) and leaves other grades unchanged.
- `dryGrainLot` (`drying.ts:331-373`) calls it at `:364`, conserves dry matter, computes a drying cost and returns the updated lot. `aerateGrainLot` calls it at `:928` and reprices via `gradeValueRetention` (`:936-940`).
- `manage_storage` (`tools/registry/storage.ts:231`) handles `action === 'dry_batch' || 'dry'` at `:395`, resolves dryer capacity (`:419-435`), calls `dryGrainLot` (`:437`), applies the regrade at `:448-451`, applies heat damage at `:459-469`, posts a balanced `storage`/`cash` ledger entry (`:483-502`), and writes the graded lot into `state.inventory` at `:503-514`. The over-capacity branch also calls `dryGrainLot` on the accepted bushels (`:537`). [[lat.md/marketing-channels#Elevator and freight]]

## What is broken or missing for an AI agent

- `grainGradeAfterDrying` ignores storage-aged grades (US No. 2/3/sample) and `malting`, so drying a lot that lost grade to days in storage cannot recover it (F-04). This is inherent to the helper, not a wiring bug.
- Heat damage from high drying temperature overrides the recovered grade with `heat_damaged` (`storage.ts:466`), an unlisted grade that falls to `DEFAULT_GRADE_DISCOUNT = 0.05` (`market-sale-paths.ts:39,41`).
- No dry-run preview of the resulting grade/price is published in observation; the agent sees `dryingFeeCentsPerBuPoint` at sale but not the post-dry quote.

## How to fix

Extend `grainGradeAfterDrying` to recover one storage-age step when moisture is brought into the safe band, and publish a `dryingPreview` (grade + payable quote + cost) in `saleableLots`.

## Evidence

- `src/farmbench/engine/crop-quality.ts:834-843`, `drying.ts:331-373,866-940`, `tools/registry/storage.ts:395-514,537`.
- Live caller chain: `manage_storage#dry_batch → dryGrainLot → grainGradeAfterDrying → state.inventory → settledLotPriceCents`.
- Probe unavailable (F-07). [[lat.md/crops#Yield and harvest]]
