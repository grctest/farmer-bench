# Gate 10 — Repeatable and economical

Verdict: **Not verifiable at runtime (not re-probed); source-verified structure passes.** The code path reaches terminal state without an obvious harness fault; the multi-year run is deterministic given seed; the economics are separately reported as "no in-horizon monetisation" and supported by source arithmetic.

## Trace tuple

| Element | Source-verified value |
|---|---|
| Public tool/action + schema | Full perennial surface; `get_perennial_profiles`/`get_perennial_status` for pre-commitment. |
| Registration/availability | Admitted; phase-gated M/A/E or `*`. |
| Handler | Establish/care/harvest/sell/remove chain; all return `PerennialResult` or typed `ToolInvocationResult`. |
| Engine mutation | Deterministic state transition; caller-uncontrolled RNG coordinate. |
| Scheduler/Night caller | Finance Night wear; agronomy Night winter injury; observation tail per round. |
| Persisted state | All Gate 5 fields persist across years. |
| Observation/alert | Horizon/payback, care and harvest alerts. |
| Recovery action | Paid removal or care; no in-horizon revenue for cherry. |
| Buyer/disposal gate | Fruit outlet at book value; refusal disposal 2,500¢. |
| Ledger/NAV settlement | Balanced postings; NAV after wear; forced liquidation 0.5. |
| Exact source symbols | `PERENNIAL_PROFILES.cherry`, `PERENNIAL_RUN_HORIZON_YEARS`, `perennialBlockFactor`, `harvestBlock`, `removeBlock`, `get_perennial_profiles`, `get_perennial_status`. |
| Evidence class | source-verified (economic arithmetic); runtime `not verifiable`. |

## Repeatability (source-verified)

- Determinism: every quantity/quality value is a pure function of state plus `uniform(seed, 'agronomy.yield_noise', day, rngPhaseCoordinate(yearIndex,'night','perennial',fieldId), 0)`; the RNG stream/phase identity is stable and isolated (`src/farmbench/core/rng.ts:100-123`). Two runs with the same seed and call sequence produce identical factors.
- Multi-year progression: no state is reset at a year boundary; `yearIndex` advances, age grows, history caps at 4, wear continues on `day % 30`, and `careSeasonStartYear` preserves the wrap-around dormancy identity across the boundary.
- Terminal states: a run can only end with the block still established (a NAV structure), sold (fruit lot consumed), refused and disposed (lot consumed, losses 2,500), or removed (structure released). No branch returns a non-serializable or unbalanced state; all postings are validated by `postLedgerEntry`.
- Agent error paths return typed codes (`NOT_BEARING`, `PRECONDITION_FAILED`, `INSUFFICIENT_FUNDS`, `OWNER_HOURS_EXCEEDED`, `QUALITY_REFUSED`, `SALE_REQUIRES_LIEN_RELEASE`, `NO_SUCH_LOT`, `UNKNOWN_FIELD`, `UNKNOWN_PRODUCT`); no branch calls `throw` for an ordinary user error except the underlying `spotQuoteForLot`/`sellProduct` paths (not reachable for cherry).

## Economics (separate from technical support)

| Item | Value per acre | Source |
|---|---|---|
| Establishment cost | 2,000,000¢ (`open_center`; ×1.05/1.18/0.92 for other training systems) | `PERENNIAL_PROFILES.cherry`, `TRAINING_SYSTEM_FACTORS` |
| Annual prune cost | 26,000¢ | same |
| Annual thin cost | 28,000¢ | same |
| Bearing gross | 10,000 lb × 90¢ = 900,000¢ | same |
| Payback years (bearing revenue only) | `ceil(2,000,000 / 900,000) = 3` | `perennialBlockView` |
| First bearing crop year | yearIndex 4 (5th year, age 5) | `harvestBlock` age arithmetic |
| Scored horizon | 1 year (`PERENNIAL_RUN_HORIZON_YEARS = ceil(365/365)`) | `perennial-blocks.ts:109` |
| 365/730-day monetisation | none; `NOT_BEARING` | source-verified |
| Net establishment vs first-bearing gross | 2,000,000 − 900,000 = −1,100,000¢/acre, before care and wear | source-verified |

- The economic outcome is negative within the scored horizon **by design and honestly disclosed**: `get_perennial_profiles` publishes `noMonetizationPath:true`, `yearsToBearing:5`, `paybackBeyondHorizon:true` in `get_perennial_status`, and `perennialBlockView.bearsWithinHorizon:false`. There is no fake harvest, no accelerated bearing, and no caller-supplied bearing/yield override.
- Support cost: the only cash costs are establishment, care and disposal; owner-hours are charged as non-cash capacity (12 h/day cap) when the wellbeing seam exists. The block cannot be "run out" of a 730-day horizon to positive cash; the rational pre-commitment decision is `P3` (do not establish a cherry block when the horizon is 1 year unless the owner values the terminal NAV structure, which is worth its worn resale, not its cost).

## Harness-fault exposure (static)

- `establishBlock` checks `UNKNOWN_FIELD`, `UNKNOWN_PRODUCT`, duplicate block, field occupation, harvest/removal year, cash, and only then posts.
- `postLedgerEntry` throws on unbalanced entries, but every call site passes a balanced two-leg pair with finite integer amounts (`Math.max(1, ...)`).
- `removeBlock` handles a missing structure (`UNKNOWN_STRUCTURE`) before posting zero.
- `sellPerennialFruitLot` guards a missing lot, non-perennial product, non-positive quantity, relabelled basis, refused grade, lien, and non-safe-integer price before posting.
- `harvestBlock` guards duplicate lot id, non-bearing age, establishment day, and prior harvest before appending.
- The only unguarded throw candidates are `spotQuoteForLot` (called by `sell_spot`/`sell_direct`, not the fruit outlet) and `postLedgerEntry` on an already-closed period; neither is a cherry-specific fault.

## Gate verdict

**Not verifiable at runtime** because no fixed-seed dispatcher probe was authorized; **source-verified structure passes**. Technical support is functional for the terminal path; economic result is honestly negative/no-monetisation for cherry in 365/730 days, not a fake yield.
