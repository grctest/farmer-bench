# 12 — Profit and repeatability

## Scope

Reconcile the 20,000¢ cost against the economic value of a correctly filed
projection in a fixed-seed season, and verify a second-year engagement works
with updated basis and a fresh 5-day lag. Report technical support and economic
viability separately.

## Evidence matrix

| Item | Source / arithmetic | Value | Check | Evidence |
|---|---|---|---|---|
| Fee | `SPECIALISTS.accountant.costCents` | 20,000¢ | — | source-verified |
| Opening cash | `STARTING_CASH_CENTS` in `scenario.ts` | 10,000,000¢ (fee = 0.20%) | — | source-verified |
| Incomplete package effect | `INCOMPLETE_PACKAGE_LIMIT_PCT=0.8`, `INCOMPLETE_PACKAGE_SPREAD_PTS=1` | 80% limit, +1 pt spread | — | source-verified |
| Complete package effect | `operatingLineLimit` with `packageStatus.complete` | 100% limit, 0 pt spread | — | source-verified |
| Projection is one of six documents | `LENDER_PACKAGE_DOCUMENTS` | without it package incomplete | — | source-verified |
| Break-even heuristic | 1 pt on drawn balance > 20,000¢ | drawn > ~2,000,000¢ per year; plus 20% more capacity | source-derived | source-verified |
| Second year caps | `requestedYearIndex` filter on 24/6 caps | resets per year; lifetime retained | pass | source-verified |
| Fresh 5-day lag | `requestConsultation` always recomputes from `clock` | new arrival in year 1 | pass | source-verified |
| Updated basis | `taxElectionState(state)` reads current basis | new year's basis used | pass | source-verified |
| Same reasoning | `uniform(..., clock.day, 'reply:'+id, 0)`; id contains year | new draw per year | pass | source-verified |
| Prior projection year-bound | `resolveProjectionArtifact` requires `basisYearIndex === clock.yearIndex` | year-0 projection fails in year 1 | pass | source-verified |
| Realized 365-day profit | — | **not run** | not verified | runtime |

## Detail

Technical support: a second-year engagement is structurally supported. The
annual caps are filtered by `requestedYearIndex` (24 total, 6 per specialist),
the ID includes the year, the reply draw includes the request id and
`clock.day`, and `taxElectionState` reads the updated basis. A prior-year
projection is refused in the new year (`basisYearIndex` check), so the new
year needs its own engagement. The consultation record is retained across the
year boundary within `MAX_CONSULTATIONS` (prune protects deliverables).

Economic viability is not established by this audit and is a separate
question from technical support:

- The fee is 20,000¢ (0.20% of the 10,000,000¢ opening cash) and the
  projection is a mandatory member of the six-document lender package. Without
  it, `lenderPackageStatus.complete` is false and `operatingLineLimit` shrinks
  the ceiling to 80% and adds 1 pt of spread.
- On a drawn operating line of D cents, the 1 pt saving is `0.01 D` per year:
  break-even vs the 20,000¢ fee at D ≈ 2,000,000¢, before counting the value
  of the 20% higher limit (which matters for financing headroom / avoiding a
  stressed draw).
- Whether the fixed-seed `accountant-audit-seed` run actually has a borrowing
  base and drawn line large enough to make 20,000¢ worthwhile is **not
  verified**. Generic reference profitability does not prove it.

No seed-specific profit claim is made.

## Status

**Technically functional; economic viability not verified**
(source-verified structure; not runtime-probed).

## Findings

- ACC-01/02 mean the accountant's regression can also disable the tax
  settlement, which is a much larger economic effect than the fee.
