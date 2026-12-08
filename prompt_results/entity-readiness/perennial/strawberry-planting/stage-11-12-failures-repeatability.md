# Stages 11–12: failure modes/recovery and profit/invariants/repeatability

Fixed setup: seed 42 · current ruleset · opening "standard diversified farm" · horizon 365 days.
Runtime: not re-probed. **source-verified**.

## Stage 11 — Failure modes and recovery

| Scenario | Rejection | Non-destructive | Source (file:line) |
|---|---|---|---|
| non-empty field | `FIELD_OCCUPIED` | yes | `perennial-blocks.ts:342-355` |
| insufficient cash | `INSUFFICIENT_FUNDS` | yes | `:357-359,453-455,504-506` |
| out-of-window prune/thin | `PRECONDITION_FAILED` + window data | yes | `:443-445,494-496`; `registry/perennial-blocks.ts:110-134` |
| repeated work in year | `PRECONDITION_FAILED` | yes | `:446-448,497-499` |
| NOT_BEARING harvest | `NOT_BEARING` | yes | `:863-870` |
| low grade | `QUALITY_REFUSED` (paid disposal only) | yes | `:1055-1057,1133-1190` |
| lien-blocked sale | `SALE_REQUIRES_LIEN_RELEASE` | yes | `:1058-1061` |
| stale structure after removal | filtered; next call `NO_PERENNIAL_BLOCK` | yes | `:1200-1201,1255-1257` |

No failure path appends a lot or posts cash; all return before mutation.

## Stage 12 — Profit, invariants, repeatability

- **Invariants:** `invariants-extra.ts:485-502` (crop, training, day 1..365, load 0..100, history
  length/score). Malformed blocks throw before persistence.
- **Persistence:** block state lives on `FieldState` and survives ticks/phases/years; skipped-year
  backfill (`perennial-blocks.ts:822-847`) marks gaps, but enhancement finding NEW-01 shows it can
  also evict the current-year real record after four missed bearing years, so the series is not
  fully honest.
- **Repeatability:** second-year harvest is the same path with a higher age factor (clamped 1.2);
  lot ids are per-year so no duplicate-lot collision. Runtime not re-probed.
- **Economics (arithmetic):** first-year per-acre gross ≈ 14,000 × 110 × 0.917 ≈ 1.41M¢, haircut
  50% → ≈ 0.71M¢, minus 600k establishment and ~30k care; year 2 at the 1.2 clamp ≈ 1.85M¢ × 0.5
  ≈ 0.92M¢. Marginal-to-positive on plan numbers, but the band is unverified (ST-01) and one seed
  cannot establish profitability.
- **Technical vs economic:** technically the in-year loop is supported for strawberry; economically it
  is provisional.

**Stages 11–12 verdict: functional technically; economic viability unverified.**
