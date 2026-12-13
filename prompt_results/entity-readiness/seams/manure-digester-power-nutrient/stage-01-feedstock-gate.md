# Stage 1 - Feedstock gate and digester build

Herd feedstock gates `build_digester`; at most one digester exists at a time,
with a unique id and capital posted once per asset lifecycle.

## Evidence matrix

| Attribute | Value | Evidence |
|---|---|---|
| Public tool | `build_digester` (markets, phase `M/A/E`, order 133) | source-verified `src/farmbench/tools/registry/diversification.ts:323-348` |
| Schema | `["action"]` only | source-verified `src/farmbench/tools/input-schema-fallbacks.json` (`build_digester`), generated at `registry.ts:390-418` |
| Registration | one entry, no placeholder, provider-visible | source-verified `registry.ts:195` (`diversificationToolEntries`), `:986` |
| Availability | no `available`/`prerequisite` predicate; phase-gated only | source-verified `diversification.ts:325-327`, `registry.ts:955-978` |
| Handler | `buildDigester(state, state.clock)` | source-verified `diversification.ts:331-332` |
| Engine | `buildDigester` | source-verified `src/farmbench/engine/diversified-enterprises.ts:1078-1211` |
| Herd gate | `DIGESTER_MIN_HEAD = 100`; `head < 100` -> `SCALE_NOT_MET` with `requiredHead`, `currentHead`, `navDeltaCents`, `enablingTool: buy_livestock` | source-verified `diversified-enterprises.ts:262`, `:1082-1093` |
| Power gate | `powerAvailable(state)` else `PRECONDITION_FAILED` (`power_unavailable`) | source-verified `diversified-enterprises.ts:1095-1105`, `src/farmbench/engine/power-system.ts:236-245` |
| Single build | any existing digester -> `ALREADY_BUILT` | source-verified `diversified-enterprises.ts:1106-1109` |
| Funds gate | `cashCents < 2,000,000` -> `INSUFFICIENT_FUNDS` | source-verified `diversified-enterprises.ts:1110-1121` |
| Asset id | `DIGESTER-<yearIndex>-<n>` from the current digester list | source-verified `diversified-enterprises.ts:1126`, `:486-499` |
| Capital post | equipment debit / cash credit behind `digester-capital:<lifecycle>` | source-verified `diversified-enterprises.ts:1142-1151` |
| Decommission | losses debit / `accounts_payable` credit, 10% of capital, behind `decommission-book:<lifecycle>` | source-verified `diversified-enterprises.ts:1122-1124`, `:1152-1169` |
| Persisted state | one `DigesterState` plus one matching structure | source-verified `diversified-enterprises.ts:1180-1194` |
| Observation | `get_enterprise_status.digesterStatus` (installed, herd head, shortfall, `gateMet`, revenue, liability, condition) | source-verified `diversification.ts:505-543` |
| Invariant | `assertDiversifiedState` validates digester id, dates, capital, revenue, liability | source-verified `src/farmbench/engine/state/invariants-extra.ts:245-330` |

## Trace

`build_digester` -> `buildDigester` (`diversified-enterprises.ts:1078`). The herd
total is summed from `state.livestock` (`:1082`); the herd, power, single-instance
and cash gates all run before any mutation, so a refused build returns the
untouched `state` (`diversification.ts:333-344`). On success the capital ledger
posts once (`:1142-1151`), the 10% decommission liability is booked to
`accounts_payable` behind its own once key (`:1152-1169`), one `DigesterState`
with id `DIGESTER-<yearIndex>-1` is appended (`:1125-1133`, `:1191-1194`) and a
structure with `resaleValueCents = 60% of capital` is added (`:1180-1190`).
No scheduler or Night system calls `buildDigester`; it is agent-driven only.

## Gates

- Exposed: **pass** - one registry entry, no placeholder, no-arg schema.
- Reachable: **pass** - herd >= 100, power available, cash >= 2,000,000c; the
  status tool publishes the herd gate, shortfall and `gateMet`.
- Executed: **pass** - real handler, real mutation, `ALREADY_BUILT` guard.
- Effective: **partial** - capital and liability post once, but the advertised
  NAV delta (F8) does not match what the build does to NAV.
- Observable: **partial** - `enablingTool` is `buy_livestock` whenever no digester
  exists, even when the herd gate is already met (F5); `settlementDueDay: 365`
  is published although the engine enforces no due day (F5).
- Durable: **pass** - structure and payable survive the tick; the payable is
  discharged only by `retireDiversifiedEnterprise` (`:1369-1509`).

## NAV arithmetic (source-verified)

Immediately after a build at 100+ head: structures `+1,200,000`
(`scoring.ts:824-830` sums `structureNavBasisCents`, `:454-462`), cash
`-2,000,000`, `accounts_payable` obligations `-200,000`
(`scoring.ts:1575-1600`, folded into NAV at `:1063-1068`). Immediate delta is
**-1,000,000c**. `digesterNavDeltaCents()` returns
`1,000,000 + 1,200,000 - 2,000,000 - 200,000 = 0`
(`diversified-enterprises.ts:1035-1043`) and `build_digester` returns it as
`navDeltaCents` (`:1200`) - a one-season figure presented next to an immediate
7-figure NAV fall. One season later, at 150 head, the true delta is
`-1,004,500 + 1,200,000 + 3,000 - 200,000 = -1,500c`, not 0: the helper omits the
4,500c digestate cost (2c/kg booked + 1c/kg handling).

## Economic reading (source-verified arithmetic)

Capital 2,000,000c buys a 1,200,000c structure mark, a 1,000,000c/year flat
contract and a 200,000c cleanup payable. One season is roughly break-even
before the digestate cost and slightly negative after it; profitability depends
on a second year of revenue that a 365-day horizon cannot reach. Technical
support and economic viability are reported separately: the asset is wired, the
return is not demonstrated.
