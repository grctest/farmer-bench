# Evidence and settlement

**Scope:** does a fixed-seed 365-day year show invariants holding, or are fractional-kg lots and t/cwt conversions recorded breaking it?

## Runtime evidence (seed 1)

- **P8b (runtime-probed):** the fractional cwt path is real and live:
  - 1000 cwt potato lot on an 8000 kg/day `grader_sizer` line →
    `L-CWT.quantity = 823.6301902520979 cwt`,
    `L-CWT-GRADED.quantity = 169.31501735798597 cwt`.
  - `assertStateInvariants` **PASS** after the write.
  - A 100 cwt lot that fits entirely in capacity produced `96 cwt` (integer) — i.e. full-capacity cases can look clean even though the code path is unrounded.
- **P3 (runtime-probed):** `fertilise_field` + `applyFertilizerWorkOrder` leaves `4506.2 lb` in the fertilizer lot; hub PASS.
- **Settlement (P4b, runtime-probed):** the live sale settles money in integer cents; `assertSaleAmounts` (`src/farmbench/engine/markets.ts:1162`) only requires integer quantity for units other than `kg`/`lb`/`L` — mass/volume sales are explicitly allowed to be fractional. Money side is sound.
- **Committed 365-day seed-1 reference:** `docs/reference/scripted-year-baseline.json`: `days: 365`, seed `1`, `outcome: completed`, `harvestedCropLots: 0`, `openingNavCents 35110638`, `terminalNavCents 12064668`, `finalHash 362bcd64…`. It contains no key recording quantity integrality or invariant failures, and no harvested crop lots, so the year-scale artifact neither proves nor disproves the quantity invariant.

## What works

- The money invariant holds through settlement: postings are integer cents, balanced and safe, and the hub passes.
- In the seed-1 year the simulation completes with a stable hash and no invariant exceptions.
- Fractional units are consistently treated as fractional across the sale path (`assertSaleAmounts`), the invariant hub (`isFractionalInventoryUnit`) and the post-harvest converter (`kgToLotUnit`) — the *implementation* is internally consistent.

## What is broken or missing

1. **The recorded evidence breaks the prompt's safe-integer quantity invariant.** Fractional cwt/lb lots are created by public tools and accepted by the hub (P8b, P3, P6). The lens says "fractional-kg lots and t/cwt conversions recorded breaking it"; confirmed.
2. **The 365-day reference artifact is not evidence for this lens.** It records `harvestedCropLots: 0` and has no safe-integer fields, so the year-scale evidence gap remains. A full live dispatcher year was not feasible here (≈10 s+ per simulated day) — see [verification.md](verification.md#limitations).
3. **Residual-capacity rounding bug (P8b):** after a partial pass reported `7999.999999999999` kg consumed on an 8000 kg line, a subsequent 10 kg lot on the same line threw `HARNESS_ERROR: ledger entry amount must be a positive safe integer` because the tiny residual (`~1e-12` kg) produced a zero-cost ledger posting that `validatePostingEntries` rejects. Evidence: `source-verified` `postharvest.ts:508–706` + `ledger.ts:664`; `runtime-probed` P8b.

## Fix

- Round `consumedUnits`/`keptUnits` in `processHarvestLot` and `quantityLb` in `applyFertilizerWorkOrder` to integers (or change the documented contract to allow fractional mass — see finding F1).
- In `processHarvestLot`, clamp the processed mass to remaining capacity using an epsilon and skip the ledger posting (or tolerate a zero line) when `costCents === 0`, so a 1e-12 residue cannot crash a grading run.
- Extend `docs/reference/scripted-year-baseline.json` (or the year-runner output) with a quantity-integrity summary: count of non-integer lots and whether the hub would reject them.
- Add a full-year CI probe that runs with a crop-producing scenario, because the default seed-1 scripted year never harvests (`harvestedCropLots: 0`).

## Status

- Evidence class: `source-verified` + `runtime-probed` (P3, P4b, P6, P8b) + `committed-reference`
- Outcome: **money settlement passes; quantity invariant is broken by fractional mass/volume writes; year-scale evidence not re-run live.**

