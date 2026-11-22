# Stage 6 — Settlement

Smoke-damaged grades and spoilage must be reflected in delivered bushels and revenue, not just in notices. The sale paths do pay settled, grade-adjusted lot value with caller prices ignored, and both grain-safety grades are in the discount table — but the two dock channels are **not reconciled with each other**: a mycotoxin regrade overwrites a more severe `smoke_damaged` grade, and the 10 % book-value cut is applied before an independent 35 % grade haircut with no test of the combined result.

## What works

- `sell_spot` (`registry/markets.ts:160`) settles an explicitly graded lot by id through `sellSpotLot` ([[lat.md/events-markets#Markets and prices]]), and `settle_elevator` (`registry/logistics.ts:550`) prices through a scale ticket with moisture shrink, cracked-grain dockage and bin-mixing dockage (`:690-793`). Both use `settledLotPriceCents` (`market-sale-paths.ts:140-192`), which prefers the lot's settled value but caps it against the grade-adjusted market quote and ignores caller-supplied prices. [[lat.md/enterprise-economics#Chains and sale paths]]
- `GRADE_DISCOUNTS` includes `smoke_damaged: 0.35` and `sample: 0.15` (`market-sale-paths.ts:22-37`), and `qualityAdjustedPriceCents` / `gradeMultiplier` apply them (`:61-69,217-221`). An unknown grade falls back to a safe 5 % haircut (`:40-44`), so no grade is treated as premium by accident.
- `smoke_damaged` survives storage: it is absent from `GRAIN_AGE_LADDER` (`engine/markets.ts:529-534`), and `grainGradeAfterDrying` only regrades `'high moisture'` (`crop-quality.ts:798-807`), so Night shrink and drying do not wash the grade away before sale.
- The mycotoxin dock is enforced at both sale tools: risk `>= 50` passes `'sample'` to settlement (`registry/markets.ts:433-436,468-473`; `registry/logistics.ts:716-717,750-756`), so long-held wet grain loses 15 % even when no physical shrink was noticed.
- Bushel-side shrink is real and reconciles value: the Night tick reduces `lot.quantity` and reprices `valueCents` pro rata (`market-system.ts:281-295`), so delivered bushels and cash both fall after spoilage. [[lat.md/crop-operations#Hauling and storage]]

## What is broken or missing for an AI agent

- **Mycotoxin regrade overwrites the more severe smoke grade.** Both sale paths compute `effectiveGrade = suspect ? 'sample' : (lot.grade ?? 'US No. 1')` (`registry/markets.ts:434-436`, `registry/logistics.ts:716-717`). A lot that is already `smoke_damaged` (35 % dock) and also scores `>= 50` is sold as `sample` (15 % dock) — the *less* severe grade wins. The agent cannot predict or audit which dock applies, and dust-fire damage is silently under-priced on exactly the wet lots most likely to be both.
- **Unreconciled double loss.** `recordBinEntry` already cut `valueCents` 10 % (`bin-entry.ts:93,107-115`); settlement then applies the grade haircut to a price basis that may still be that reduced `valueCents` (`market-sale-paths.ts:144-146,153-183`). No code or test defines whether the intended total loss is 10 %, 35 %, ~41.5 %, or the market-cap minimum. [[lat.md/compliance-trade]]
- **No dockage reconciliation in the tool result or observation.** `buildObservation` has no lot-level value reconciliation (no `dustDockCents`, `mycotoxinDockCents`, `spoilageBu`), and `noticeEnablingTool` (`observe.ts:2165-2179`) has no mapping for `BIN_DUST_FIRE_LOSS` / `SILO_HEATING` / `WET_HOLDING_LIMIT`, so an agent cannot verify that its cooling/drying spend actually reduced settlement losses.
- **Grade table coverage gap.** `GRADE_MULTIPLIERS` (`market-sale-paths.ts:199-214`) has no `smoke_damaged` entry; the product-sale fallback `gradeMultiplier` derives 0.65 from `1 − gradeDiscountRate` (`:217-220`), which happens to match but is a second source of truth that can drift from `GRADE_DISCOUNTS`.

## How to fix

1. Pick the worst applicable grade when settling: `effectiveGrade = mostSevere(lot.grade, suspect ? 'sample' : null)` using `GRADE_DISCOUNTS` to rank, in both `registry/markets.ts:434-436` and `registry/logistics.ts:716-717`; add a seeded test for a lot that is both `smoke_damaged` and mycotoxin-suspect asserting the 35 % dock, not 15 %.
2. Choose one authoritative loss channel for dust fire (book-value cut *or* grade discount) and add a settlement reconciliation object (`grossCents`, `dustDockCents`, `mycotoxinDockCents`, `spoilageBu`, `netCents`) to the sale result and to a new observation line.
3. Add `smoke_damaged` explicitly to `GRADE_MULTIPLIERS` so `gradeMultiplier` and `gradeDiscountRate` cannot diverge.
4. Add a `get_grain_safety_settlement` read tool that projects the same reconciliation before sale, so the agent can choose dry-now vs hold-and-sell with real numbers.

## Evidence

Source-verified: `registry/markets.ts:160,428-436,468-473`; `registry/logistics.ts:550,711-717,750-793`; `market-sale-paths.ts:22-44,61-69,140-192,199-221`; `bin-entry.ts:93,107-115`; `market-system.ts:281-295`; `engine/markets.ts:529-534`; `crop-quality.ts:798-807`; `observe.ts:2165-2179`. Runtime probe unavailable (environment EIO), see folder README.
