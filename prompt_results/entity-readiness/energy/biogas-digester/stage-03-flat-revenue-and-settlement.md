# Stage 3 - Flat revenue and settlement

**Verdict: Partially functional.**
**Evidence class: source-verified.** No runtime probe was performed.

## Question

Does `settleBiogasRevenue` pay the flat 1,000,000c once per year, reject a duplicate specifically, refuse a caller-supplied amount, and keep paying only while the facility is justified?

## Evidence matrix

| Trace item | Evidence |
|---|---|
| Public tool/action | `settle_biogas_revenue` (`markets`, `M/A/E`), order 134 (`diversification.ts:347`). |
| Handler | `:356-378`: calls the engine, then overrides `revenueCents`/`flatCashCents` with `DIGESTER_ANNUAL_REVENUE_CENTS` and computes `digestateCoproductCents` from inventory deltas. |
| Engine | `settleBiogasRevenue` (`diversified-enterprises.ts:1214-1341`). |
| Prerequisite | No digester -> `PRECONDITION_FAILED`, `enablingTool: build_digester` (`:1219-1226`). |
| Once-per-year | `lastSettledYearIndex === yearIndex` **or** ledger once key `biogas-settlement:<lifecycle>:<year>` -> `ALREADY_SETTLED` (`:1227-1233`); posting carries the key (`:1238-1255`). |
| Payment | `cash` debit / `other_income` credit of `digester.annualRevenueCents` (`:1238-1255`). |
| Digestate | `digestateKg = max(1, head x 10)`; value `kg x 2` booked to inventory; production cost `kg x 2` charged to cash; handling `kg x 1` charged to cash (`:1234-1301`). |
| Persisted state | `digesters[0].lastSettledYearIndex = clock.yearIndex` (`:1332-1338`); inventory lot `DIGESTATE-<digesterId>-<year>` (`:1302`, `:1317-1326`). |
| Observation | `digesterStatus.lastSettledYearIndex`, `digestateLots[]`, `flatRevenue`, `enablingTool`. |
| Ledger / NAV | Cash net `+1,000,000 - digestateValue - digestateCost`; inventory asset `+digestateValue`. |
| Exact symbols | `settleBiogasRevenue`, `biogasSettlementOnceKey`, `BIOGAS_REVENUE_IS_FLAT`, `DIGESTATE_*`. |

## Trace

1. The engine requires a digester, then checks the year stamp and the ledger once key.
2. It pays the flat contract from the persisted record, mints the digestate lot from current head, and charges the digestate production/handling costs from cash.
3. The tool restates gross revenue and the coproduct value separately.
4. A repeat call returns `ALREADY_SETTLED` and moves nothing.

## What holds

- Exactly-once annual settlement (stamp + ledger key).
- Duplicate is specific and non-destructive.
- No caller amount: the tool reads no amount argument, and the payment comes from the record.
- Digestate is a real inventory lot, integer kg.

## Gaps

- **No ongoing feedstock gate** (EN-BG-01): the flat payment continues with zero head; only the digestate quantity floors at 1 kg. Sold-out herd still collects 1,000,000c/yr.
- **Reported revenue overstates net cash** (EN-BG-04): the engine returns `1,000,000 - digestateCost`, the tool overwrites it with `1,000,000`; cash actually rises by `1,000,000 - digestateValue - digestateCost` (997,000c at 100 head).
- **Digestate expensed twice in the ledger** (EN-BG-04): production debits `fertilizer` 2,000c and application debits `fertilizer` again for the consumed value.
- **No deadline alert / Night caller** (EN-BG-05): a skipped year is silently forfeited.

## Finding links

EN-BG-01 (Medium), EN-BG-04 (Low), EN-BG-05 (Low).
