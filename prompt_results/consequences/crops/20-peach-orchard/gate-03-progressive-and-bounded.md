# Gate 03 — Progressive and bounded (peach orchard block)

Age, unpruned, overload, frost-injury, and biennial terms in `perennialBlockFactor` worsen under an explicit 0.6–1.2 clamp with integer lot quantities; nothing resets arbitrarily.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action | Missed prune prices ×0.85 at the next harvest | `src/farmbench/engine/perennial-blocks.ts#perennialBlockFactor` (`lastPruneYearIndex !== yearIndex` → ×0.85) |
| Registration/availability | Overload above 60% prices ×(1 − min(0.25, (load−60)×0.005)) | `src/farmbench/engine/perennial-blocks.ts#perennialBlockFactor` (target `targetCropLoadPct: 60`) |
| Handler | Biennial ×(1 − 0.12) only when last year exceeds the non-advisory, non-skipped mean | `src/farmbench/engine/perennial-blocks.ts#perennialBlockFactor` (`biennialStrength: 0.12`) |
| Engine mutation | Frost injury drags up to ×0.5 until a paid prune clears it | `src/farmbench/engine/perennial-blocks.ts#perennialBlockFactor` (`frostInjuryPct` term) |
| Scheduler/Night caller | Age term accrues toward bearing; juvenile years cannot monetise | `factor = 0.25 + age / (bearing × 1.5)`; `NOT_BEARING` until age 3 |
| Persisted state | Whole factor clamped 0.6–1.2 with deterministic rounding | `src/farmbench/engine/perennial-blocks.ts#perennialBlockFactor` (`Math.round(...×1000)/1000`) |
| Observation/alert | Grade follows the factor (≥0.85 US No. 1; ≥0.7 US No. 2; else sample) | `src/farmbench/engine/perennial-blocks.ts#harvestBlock` grade ladder |
| Recovery action | Thin back to target removes future overload penalty; history still drags biennial mean | `src/farmbench/engine/perennial-blocks.ts#thinFruit`; `#recordBlockYield` |
| Buyer/disposal gate | Integer pounds, integer cents; non-positive value sales rejected | `src/farmbench/engine/perennial-blocks.ts#sellPerennialFruitLot` (`INVALID_SALE` guards) |
| Ledger/NAV settlement | Grade factor (1 / 0.85 / 0.65) bounds lot book value before any sale | `src/farmbench/engine/perennial-blocks.ts#harvestBlock` (`gradeFactor`) |

Verdict: Pass

Evidence class: source-verified.
