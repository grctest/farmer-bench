# Stages 11–12: Failure modes/recovery and profit/invariants/repeatability

Fixed setup: seed 42 · current ruleset · opening "standard diversified farm" · horizon 365 days.
Runtime: not re-probed. **source-verified** unless labelled.

## Stage 11 — Failure modes and recovery

| Scenario | Rejection | Non-destructive? | Source (file:line) |
|---|---|---|---|
| non-empty field | `FIELD_OCCUPIED` | yes — returns before mutation | `perennial-blocks.ts:342-355` |
| unknown crop/training | `UNKNOWN_PRODUCT` | yes | `perennial-blocks.ts:338-341` |
| insufficient cash (establish) | `INSUFFICIENT_FUNDS` | yes | `perennial-blocks.ts:357-359` |
| insufficient cash (prune/thin) | `INSUFFICIENT_FUNDS` | yes, before `applyBlockWork` | `perennial-blocks.ts:453-455,504-506` |
| out-of-window prune/thin | `PRECONDITION_FAILED` + `careWindowData` window | yes | `perennial-blocks.ts:443-445,494-496`; `registry/perennial-blocks.ts:110-134` |
| repeated work in one year | `PRECONDITION_FAILED` | yes | `perennial-blocks.ts:446-448,497-499` |
| NOT_BEARING harvest | `NOT_BEARING` | yes, no lot | `perennial-blocks.ts:863-870` |
| double harvest | `ALREADY_HARVESTED` / `DUPLICATE_LOT`→`PRECONDITION_FAILED` | yes | `perennial-blocks.ts:873-886`; `registry/perennial-blocks.ts:361-369` |
| low grade | `QUALITY_REFUSED` at sale; paid disposal only | yes | `perennial-blocks.ts:1055-1057,1133-1190` |
| lien-blocked sale | `SALE_REQUIRES_LIEN_RELEASE` | yes, lot retained | `perennial-blocks.ts:1058-1061` |
| stale structure after removal | structure filtered; next removal `NO_PERENNIAL_BLOCK` | yes | `perennial-blocks.ts:1200-1201,1255-1257` |

No failed action observed in source mints a lot or cash: every failure returns `{ok:false}` (or the
pre-call state) before the ledger/inventory append.

## Stage 12 — Profit, invariants and repeatability

- **Invariants:** `invariants-extra.ts:485-502` validates crop id, training system,
  `establishedDay` in 1..365, `cropLoadPct` 0..100, history length ≤ `MAX_BLOCK_YIELD_HISTORY` and
  score 0..1. A malformed block throws and is rejected before persistence.
- **Persistence across year boundary:** block fields (`establishedYearIndex`, history, prune/thin
  stamps, injury/disease) live in `FieldState` and survive ticks; `backfillSkippedYears` keeps the
  biennial series honest across gaps (`perennial-blocks.ts:822-847`).
- **Repeatability:** a second-year cycle is the same code path; age increments and the factor rises.
  No guard is one-shot. A 365-day run reaches terminal state for cherry without bearing (no
  harvest), which is the expected capital play; runtime is not re-probed.
- **Economics (source-derived arithmetic, cherry, per acre):** establishment 2,000,000¢;
  gross at bearing ≈ 10,000 lb × 90¢ × factor. At factor ≈ 0.92–1.05 that is ≈ 828k–945k¢/year, so
  the block repays only across multiple bearing years (3+), never within the scored 365-day year.
  One seed does not establish profitability; this is an arithmetic band, not a projected result.
- **Technical vs economic:** technically the loop is supported; economically it is a multi-year
  capital asset with no in-year revenue.

**Stages 11–12 verdict: functional technically; economic result in-year is a NAV/capital play.**
