# Stage 2 — Condition scaling

Condition genuinely moves the quote, but through a single canonical application from a stable full-condition basis. v1's quadratic double-scaling is fixed.

## What works

- `fullConditionValueCents` (`src/farmbench/engine/machinery.ts:256-263`) returns the stamped basis, falling back to `resaleValueCents × 100 / condition` for legacy machines.
- `resaleValueAtCondition` (`:266-278`) = `basis × clamp(condition,0,100) / 100`, and `withRecomputedResale` (`:286-296`) is the canonical condition-write site used by wear (`:175-198`), repair (`:244-253`), machinery-system (`:1105-1106`) and shop jobs.
- `machineSaleQuoteCents` (`:1132-1139`) calls `resaleValueAtCondition` **once** and passes the result to `appraisalResaleCents` (`transaction-friction.ts:127-145`), which applies hours wear (capped 0.6) and age depreciation (capped 0.4) and a 0.25 haircut.
- `sell_machine` uses that quote verbatim (`src/farmbench/tools/registry/machinery.ts:548-552`); no extra `condition/100` factor remains.

## What is broken or missing for an AI agent

- **The economics are loss-making.** Even at condition 100 and zero hours, `machineSaleQuoteCents = basis × 0.75`; after `auctionSettlement`'s 3% commission and flat 15,000¢ transport, proceeds are below basis. A used machine bought at condition 58 with 2,000 h realises `basis × 0.58 × (1−0.4−0.1) × 0.75 ≈ basis × 0.2175`, then less commission/transport.
- **Condition is a perishable asset.** Wear from field work lowers condition and therefore both resale and sale quote, so a machinery-trading agent cannot hold for a better price.
- No read tool exposes the intermediate `resaleValueAtCondition` factor separately from the final quote (`get_machinery_status` does echo `conditionAtResaleCents` at `:296-299`, so the valuation chain is at least auditable).

## How to fix

- Decide product intent: either document equipment resale as deliberately loss-making and retarget the persona, or add a legitimate accretive seam (scare premium for well-maintained/rare kit, below-basis used purchases) and route the haircut through `transaction-friction.ts` with a calibration band ([[lat.md/validity#Calibration and performance]]).
- Add `wearCents`/`ageCents`/`haircutCents` detail to the quote result so the agent can see why proceeds differ from book.

## Evidence

Source-verified: `machinery.ts:175-198,244-296,1132-1139`; `transaction-friction.ts:127-145`; `tools/registry/machinery.ts:430-445,548-552,296-299`. Runtime probe unavailable (F-08).
