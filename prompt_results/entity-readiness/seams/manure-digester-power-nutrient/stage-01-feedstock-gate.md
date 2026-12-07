# Stage 1 — Feedstock gate and digester build

Herd feedstock gates `build_digester`; at most one digester exists, with a unique
id and capital posted once.

## Evidence matrix

| Attribute | Value | Evidence |
|---|---|---|
| Public tool | `build_digester` (markets, phase `M/A/E`), no args | source-verified `src/farmbench/tools/registry/diversification.ts:326` |
| Schema | `["action"]` only | source-verified `src/farmbench/tools/input-schema-fallbacks.json` (`build_digester`) |
| Registration | single entry, order 133 | source-verified `diversification.ts:324` |
| Availability | no `available`/`prerequisite` predicate; phase-gated only | source-verified `src/farmbench/tools/registry.ts:747` |
| Handler | `buildDigester(state, state.clock)` | source-verified `diversification.ts:332` |
| Engine | `buildDigester` | source-verified `src/farmbench/engine/diversified-enterprises.ts:969` |
| Herd gate | `DIGESTER_MIN_HEAD = 100`, `head < 100` → `SCALE_NOT_MET` | source-verified `diversified-enterprises.ts:262`, `:973-985` |
| Power gate | `powerAvailable` else `PRECONDITION_FAILED` | source-verified `diversified-enterprises.ts:986-996` |
| Single build | `digesters.length > 0` → `ALREADY_BUILT` | source-verified `diversified-enterprises.ts:997-1000` |
| Funds gate | `cashCents < capitalCents` → `INSUFFICIENT_FUNDS` | source-verified `diversified-enterprises.ts:1001-1012` |
| Capital post | equipment debit / cash credit, once | source-verified `diversified-enterprises.ts:1016-1024` |
| Decommission | losses debit / accounts_payable credit, 10% of capital | source-verified `diversified-enterprises.ts:1013-1015`, `:1025-1041` |
| Persisted state | `DigesterState` + `structures[]` entry | source-verified `diversified-enterprises.ts:1042-1074` |

## Trace

`build_digester` → `buildDigester` (`diversified-enterprises.ts:969`). The herd
total is summed from `state.livestock` (`:973`); the gate, power check, single-
instance check and cash check all run before any mutation, so a refused build
returns the untouched `state` (`diversification.ts:341-344`). On success the
capital ledger posts once (`:1016`), a 10% decommission liability is booked to
`accounts_payable` (`:1031-1040`), one `DigesterState` with id
`DIGESTER-<yearIndex>-1` is appended (`:1042-1049`, `:1073`) and a matching
structure with `resaleValueCents = 60% of capital` is added (`:1060-1070`).

## Gates

- Exposed: **pass** (one entry, no placeholder, schema admits the no-arg call).
- Reachable: **pass** (herd ≥ 100, power up, cash ≥ 2,000,000c; `get_enterprise_status` publishes the herd gate, shortfall and `gateMet` at `diversification.ts:519-543`).
- Executed: **pass** (real handler, real mutation, idempotent via `ALREADY_BUILT`).
- Effective: **partial** see findings F1 (advertised NAV delta) and the structure mark.
- Observable: **partial** see F5 (`enablingTool: buy_livestock` even when the herd gate is already met).

## NAV arithmetic (source-verified)

Immediately after a build at 100 head:
structures `+1,200,000` (`scoring.ts:584-590`, `:277-283`) + cash `-2,000,000`
+ obligations `-200,000` (`scoring.ts:1274-1304`) = **-1,000,000c**.
`digesterNavDeltaCents()` returns `1,000,000 + 1,200,000 - 2,000,000 = +200,000c`
(`diversified-enterprises.ts:927-933`) because it omits the decommission
liability. After one season's flat revenue the true delta is ≈ 0, not +200,000.
