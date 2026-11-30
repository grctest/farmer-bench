# Stage 6 — Sale

Audit frame: `--seed 1` (recorded, not executed) · `standard` · default opening · 365 days. Evidence **source-verified** unless labelled; runtime not re-probed.

Stage verdict: **Partially functional** (F14-04, Medium).

## Scope

`sell_fish`; lien guard, integer pounds, exact lot consumption, health-derived grade/value, cash/ledger synchronization, whether requested `lotId` is honored. No substitution of `sell_spot`/`sell_product` unless proven fish-capable.

## Evidence matrix

| Gate | Current-source evidence | Exact source symbol | Class | Verdict |
|---|---|---|---|---|
| Exposed | One registration `sell_fish` with `quantityLb` and optional `lotId`. | `src/farmbench/tools/registry/crop-animal-expansion.ts:600-631` | source-verified | Pass |
| Reachable | Lien guard applied using requested lot id; fish inventory required. | `crop-animal-expansion.ts:607-618`; `src/farmbench/engine/lender.ts#lienSaleGuard` | source-verified | Pass |
| Executed | `sellFish` validates safe-integer positive quantity and available inventory. | `src/farmbench/engine/animal-enterprises.ts#sellFish:976-1004` | source-verified | Pass |
| Effective | Grade-adjusted provisional quote reaches cash via `settledLotPriceCents`; caller price not accepted. | `animal-enterprises.ts:1013-1037`; `market-sale-paths.ts#settledLotPriceCents` | source-verified | Partial (F14-04) |
| Observable / recoverable | `INSUFFICIENT_INVENTORY`, `DEAD_FISH_NOT_SALEABLE`, `SALE_REQUIRES_LIEN_RELEASE` specific and non-destructive. | `animal-enterprises.ts:996-1004`; `crop-animal-expansion.ts:612-617` | source-verified | Pass |
| Settled / durable | Balanced cash/livestock_sales posting once; cash balance synchronized from ledger. | `animal-enterprises.ts:1047-1067` | source-verified | Pass |
| Repeatable / economical | Second sale structurally available; provisional-price margin not probed. | README.md | committed-artifact | Not verifiable |

## Complete trace

- **Public tool / action and schema:** `sell_fish` (`quantityLb`, `lotId`).
- **Registration / availability predicate:** markets domain; fish lots present.
- **Handler:** lien guard on requested id, then `sellFish(state, quantityLb, clock)` — **`lotId` is not passed through** (F14-04).
- **Engine mutation:** fish lots consumed in inventory order; cash posted once.
- **Scheduler / Night caller:** none (synchronous sale).
- **Persisted state / invariants:** unique lots; ledger balanced.
- **Observation / alert:** specific rejection codes.
- **Ledger / NAV / settlement:** catalog-backed provisional price; `FISH_GRADE_MULTIPLIER` A/C both reach cash.

## F14-04 (Medium) — requested lotId ignored for selection

`crop-animal-expansion.ts:607` reads `lotId` only for `lienSaleGuard` (610); `sellFish` filters fish lots and consumes them in array order (984-1046). A caller naming a specific grade lot can be filled from another lot, so grade/value proration does not follow the requested id. Fix and regressions in [findings-and-fixes.md](findings-and-fixes.md).

## Positive path

Sell a quantity from a single fish lot; assert cash ties to its graded provisional price and inventory decremented exactly.

## Negative / guard path

Request a nonexistent/pledged `lotId`; currently the lien guard uses the named id but selection does not — see F14-04 for proposed `NO_SUCH_LOT` behavior.

## Findings raised in this stage

- **F14-04 (Medium)** — source-verified.

## Evidence caveat

Source-only at `b170effb`; runtime **not re-probed**.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional in current source (no open finding maps to this stage). Current relevant symbols: `src/farmbench/engine/animal-enterprises.ts#sellFish`, `src/farmbench/engine/animal-enterprises.ts#fishPondStatus`, `src/farmbench/engine/animal-enterprises.ts#advanceAquacultureNight`. Historical stage analysis above is retained; no runtime probe was run.
