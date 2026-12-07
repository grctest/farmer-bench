# Stage 2 — Annual biogas settlement

`settle_biogas_revenue` pays the flat annual amount once per year and mints one
uniquely id'd digestate lot from recorded head count.

## Evidence matrix

| Attribute | Value | Evidence |
|---|---|---|
| Public tool | `settle_biogas_revenue` (markets, `M/A/E`), no args | source-verified `diversification.ts:351` |
| Schema | `["action"]` | source-verified `input-schema-fallbacks.json` |
| Handler | `settleBiogasRevenue(state, state.clock)` | source-verified `diversification.ts:357-358` |
| Engine | `settleBiogasRevenue` | source-verified `diversified-enterprises.ts:1094` |
| Prereq | no digester → `PRECONDITION_FAILED`, `enablingTool: build_digester` | source-verified `diversified-enterprises.ts:1100-1106` |
| Idempotency | `lastSettledYearIndex === yearIndex` → `ALREADY_SETTLED` | source-verified `diversified-enterprises.ts:1107-1109` |
| Flat cash | `DIGESTER_ANNUAL_REVENUE_CENTS = 1,000,000`, `BIOGAS_REVENUE_IS_FLAT` | source-verified `diversified-enterprises.ts:288`, `:301`, `:1114-1130` |
| Feedstock | `digestateKg = max(1, head * 10)` | source-verified `diversified-enterprises.ts:1110-1111` |
| Coproduct value | `kg * 2c` booked to inventory | source-verified `diversified-enterprises.ts:1112`, `:1131-1147` |
| Handling cost | `kg * 1c` (`DIGESTATE_HANDLING_COST_CENTS_PER_KG`) | source-verified `diversified-enterprises.ts:294`, `:1113`, `:1165-1176` |
| Lot id | `DIGESTATE-<digesterId>-<yearIndex>` | source-verified `diversified-enterprises.ts:1177` |
| Persist | `lastSettledYearIndex` written back | source-verified `diversified-enterprises.ts:1207-1213` |

## Trace

`settle_biogas_revenue` → `settleBiogasRevenue` (`:1094`). Guards run before any
posting (`:1100-1109`). Three ledger entries then post: revenue
(cash debit / other_income credit, `:1114`), digestate value booked to
inventory (inventory debit / other_income credit, `:1131`), digestate cost
basis (fertilizer debit / cash credit, `:1148`) and handling (fertilizer debit /
cash credit, `:1165`). The digestate lot is appended to `inventory` with
`quantity` and `valueCents` (`:1190-1201`) and the digester's
`lastSettledYearIndex` is stamped (`:1211`).

## Gates

- Exposed: **pass**.
- Reachable: **pass** (requires an installed digester).
- Executed: **pass** (real mutation, year-scoped idempotency).
- Effective: **partial** — the flat cash leg is real, but the digestate is not
  free: cash falls by `value + handling`, so the coproduct is purchased, not
  minted (see F4). No cash-sufficiency check before the cash credits (F6).
- Settled/durable: **pass** for `lastSettledYearIndex`; the digestate lot is a
  normal persisted lot.
- Repeatable: **pass** across year boundaries (new lot id per year).

## Note on timing

There is no due-day or full-year gate: a digester built and settled on the same
day collects a full year's payment (`:1107` only compares year indices). In a
365-day run this is at most one settlement per year, so it front-loads rather
than multiplies revenue.
