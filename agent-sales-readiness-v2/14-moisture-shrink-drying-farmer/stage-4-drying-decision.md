# Stage 4 — Drying decision

`estimateDrying` and `grainGradeAfterDrying` are genuinely reachable from the storage tool layer and mutate lot state, grade and value; the dried-lot paid-fee credit now prevents double charging at the elevator. This closes v1 F-04/F-05.

## What works

- `estimateDrying` (`src/farmbench/engine/drying.ts:77`) is called by `dryGrainLot` (`:345`); `dryGrainLot` (`:331-370`) rewrites `quantity`, `moisturePct`, `valueCents` and `grade = grainGradeAfterDrying(lot.grade, targetMoisturePct)` (`:364`). [[lat.md/crops#Yield and harvest]]
- `grainGradeAfterDrying` is defined in `src/farmbench/engine/crop-quality.ts:834` and has live callers in `drying.ts:364,928` and `src/farmbench/tools/registry/storage.ts:448,597`, so `dry_batch`/aeration really regrade a sellable lot.
- The paid drying fee is persisted on the lot (`dryingFeePaidCents` at `drying.ts:353-365`) and read back at `src/farmbench/tools/registry/logistics.ts:949-958`, where `dryingFeeCents = max(0, rawFee − alreadyPaid)`, so a lot dried on-farm is not charged twice.
- `aerateGrainLot` (`drying.ts:928`) also regrades after moisture change; both are reachable through the storage tools. [[lat.md/tool-catalog#Markets and logistics]]

## What is broken or missing for an AI agent

- There is no dry-run `get_drying_quote` tool that returns `estimateDrying` plus the post-dry `grade` and the net cash effect; an agent must commit `dry_batch` before seeing the regrade.
- `dryingFeePaidCents` is credited at elevator settlement but not at `sell_spot`'s drying-fee calculation (`src/farmbench/tools/registry/markets-tool-sell-spot.ts:353`), so the two sale tools can charge a dried lot differently.

## How to fix

- Expose a `dry_batch dry_run: true` preview with cost, output bushels and projected grade, and apply the `dryingFeePaidCents` credit in `sell_spot` as well as `settle_elevator`.

## Evidence

Source-verified: `drying.ts:77,331-370,928`; `crop-quality.ts:834`; `storage.ts:448,597`; `logistics.ts:949-958`; `markets-tool-sell-spot.ts:353`. Runtime probe unavailable (EIO), see folder README.
