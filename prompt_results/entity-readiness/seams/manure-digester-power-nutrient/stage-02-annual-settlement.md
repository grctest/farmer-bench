# Stage 2 - Annual biogas settlement

`settle_biogas_revenue` pays the flat annual amount once per digester asset and
year index, and mints a digestate lot from the recorded head count.

## Evidence matrix

| Attribute | Value | Evidence |
|---|---|---|
| Public tool | `settle_biogas_revenue` (markets, `M/A/E`, order 134) | source-verified `diversification.ts:348-381` |
| Schema | `["action"]` | source-verified `input-schema-fallbacks.json`, `registry.ts:390-418` |
| Handler | `settleBiogasRevenue(state, state.clock)` | source-verified `diversification.ts:357-358` |
| Engine | `settleBiogasRevenue` | source-verified `diversified-enterprises.ts:1214-1340` |
| Prerequisite | no digester -> `PRECONDITION_FAILED`, `enablingTool: build_digester` | source-verified `diversified-enterprises.ts:1219-1225` |
| Year guard | `lastSettledYearIndex === yearIndex` or once key present -> `ALREADY_SETTLED` | source-verified `diversified-enterprises.ts:1227-1232` |
| Once key | `biogas-settlement:<id>:<installedYear>-<installedDay>:<capital>:<yearIndex>` | source-verified `diversified-enterprises.ts:473-478`, `:448-450` |
| Flat cash | 1,000,000c, `BIOGAS_REVENUE_IS_FLAT = true` | source-verified `diversified-enterprises.ts:288`, `:301`, `:1238-1254` |
| Feedstock | `digestateKg = max(1, head * 10)` | source-verified `diversified-enterprises.ts:1234-1235` |
| Coproduct | `kg * 2c` booked to inventory | source-verified `diversified-enterprises.ts:1236`, `:1256-1271` |
| Cash basis | `kg * 2c` paid for the lot plus `kg * 1c` handling | source-verified `diversified-enterprises.ts:1273-1300` |
| Lot id | `DIGESTATE-<digesterId>-<yearIndex>` | source-verified `diversified-enterprises.ts:1302` |
| Net engine figure | `revenueCents = annualRevenue - handlingCost` | source-verified `diversified-enterprises.ts:1305` |
| Persist | `lastSettledYearIndex` written back | source-verified `diversified-enterprises.ts:1336` |
| Night/scheduler caller | none; agent-driven tool only | source-verified (no caller outside `diversification.ts:357`) |

## Trace

`settle_biogas_revenue` -> `settleBiogasRevenue` (`:1214`). Guards run before
any posting (`:1219-1232`). Four ledger entries post: revenue
(cash debit / other_income credit, `:1238-1254`, once-keyed), digestate value
booked to inventory (inventory debit / other_income credit, `:1256-1271`),
digestate cost basis (fertilizer debit / cash credit, `:1273-1288`) and handling
(fertilizer debit / cash credit, `:1290-1300`). The lot is appended with
`productId: 'digestate'`, `quantity` kg, `unit: 'kg'` and `valueCents`
(`:1317-1325`), and `lastSettledYearIndex` is stamped (`:1336`).

## Gates

- Exposed: **pass** - one entry, no-arg schema.
- Reachable: **pass** - requires an installed digester.
- Executed: **pass** - real mutation, once-keyed idempotency.
- Effective: **partial** - the flat cash leg is real, but there is no due-day
  or full-year gate: a digester built and settled on the same day collects a
  full year's payment (`:1227` compares year indices only). The coproduct is
  paid for in cash, so it is not a gain (F4).
- Observable: **partial** - the tool reports gross `revenueCents` and the
  coproduct value, discarding the engine's net figure (F4).
- Durable: **partial** - the year guard is per asset lifecycle, not per farm
  year: after `retire_enterprise` a rebuilt digester can settle again in the
  same year and mints the same lot id (F1).

## Economics (source-verified arithmetic)

At 150 head: 1,500 kg digestate, 3,000c inventory value, 1,500c handling.
Cash delta of one settlement is `1,000,000 - 3,000 - 1,500 = 995,500c`; the
engine reports 998,500c net (it nets only handling, `:1305`) and the tool
reports the gross 1,000,000c (`diversification.ts:373`). NAV delta of the
settlement itself is `+995,500 + 3,000 = +998,500c` before the digestate is
applied - the flat contract, not the coproduct, is the return.
