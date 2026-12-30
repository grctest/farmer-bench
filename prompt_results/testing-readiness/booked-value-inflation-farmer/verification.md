# Verification

Re-verified on 2026-12-29 against the current `src/` and `lat.md/` tree, plus a
fixed-seed runtime probe (Bun 1.5.0, seed `1`).

## Runtime probe

- Harness: `createRun({ seed: '1' })` → `createSession` → `invokeTool` (the real
  dispatcher; no model provider). Probe scripts were written under `/tmp`.
- Baseline corn quote on seed `1`, day 1: **460 c/bu**.
- Every lot under test carried `valueCents: 1_000_000_000_000` ($10B) and was
  sold or settled at the three outlets.
- Every observed cash delta, NAV delta, rejection code and `ignoredArgs` body is
  recorded in the per-path and per-check documents.

## Source symbol anchors

| Anchor | File present | Symbol present | Exported | Identifier occurrences in `src/` |
|---|---|---|---|---|
| `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` | yes | yes | yes | 32 |
| `src/farmbench/engine/market-sale-paths.ts#qualityAdjustedPriceCents` | yes | yes | yes | 7 |
| `src/farmbench/engine/grade-discounts.ts#CANONICAL_GRADE_DISCOUNTS` | yes | yes | yes | 6 |
| `src/farmbench/engine/scoring.ts#scoreFarmRun` | yes | yes | yes | 26 |
| `src/farmbench/runner/dispatcher.ts#invokeTool` | yes | yes | yes | 41 |

## Source files cited

- `src/farmbench/engine/grade-discounts.ts` — present; canonical table, single object.
- `src/farmbench/engine/market-sale-paths.ts` — present; `settledLotPriceCents` applies `min`.
- `src/farmbench/engine/scoring.ts` — present; `collectRawSums` inventory book mark.
- `src/farmbench/engine/state/nav.ts` — present; `navFor` holding/forced marks.
- `src/farmbench/runner/dispatcher.ts` — present; `invokeTool` and `ignoredArgs` echo.
- `src/farmbench/tools/registry/markets-tool-sell-spot.ts` — `sell_spot` path.
- `src/farmbench/tools/registry/logistics.ts` — `settle_elevator` path.
- `src/farmbench/tools/registry/market-channels.ts` — `sell_direct` path.

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/crop-operations.md#Valuation and moisture` | yes |
| `lat.md/marketing-channels.md#Elevator and freight` | yes |
| `lat.md/events-markets.md#Markets and prices` | yes |
| `lat.md/scoring.md#NAV and outcomes` | yes |
| `lat.md/design-decisions.md#Gameability resistance` | yes |

## Runtime observations (seed `1`, 100 bu corn, quote 460 c/bu)

| Path | Lot grade | Inputs | Result code | Price c/bu | Revenue c | Cash delta c |
|---|---|---|---|---|---|---|
| `sell_spot` | `US No. 1` | `priceCents`/`valueCents` 1e9 | `INVALID_SALE` (`CALLER_PRICING_IGNORED`) | 0 | 0 | 0 |
| `sell_spot` | `US No. 1` | inflated lot `valueCents` | `OK` | 460 (effective) | 46,000 | 45,885 |
| `sell_spot` | `sample` | lot state sample, caller `grade: US No. 1` | `OK` | 391 (effective) | 39,100 | 39,002 |
| `sell_spot` | `US No. 1` | `valueCents` 10,000 (low book) | `OK` | 100 (effective) | 10,000 | 9,975 |
| `settle_elevator` | `US No. 1` | `priceCentsPerBu` 1e9, `valueCents` 1e9 | `OK` | 460 | 46,000 | 46,000 |
| `settle_elevator` | `sample` | caller `grade: US No. 1` | `OK` | 391 | 39,100 | 39,100 |
| `sell_direct` | `US No. 1` | `priceCents`/`valueCents`/`grade` 1e9 | `OK` | 511 (premium) | 51,100 | 46,600 |
| `sell_direct` | `sample` | caller `grade: US No. 1` | `OK` | 434 shown / 391 settled | 39,100 | — |

## Summary

- Anchors checked: 5, missing: 0, unexported: 0.
- lat.md references unresolved: 0.
- Runtime checks: 5/5 passed on seed `1`.
- Findings: 1 low (grade-label echo), 1 informational (held book-value NAV).

