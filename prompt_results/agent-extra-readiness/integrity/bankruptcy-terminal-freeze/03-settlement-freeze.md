# 03 — Settlement freeze

## Contract (docs)

- `lat.md/finance.md#Obligations, tax, and bankruptcy`: the bankruptcy gate has
  a single authority so snapshots, dispatcher and scoring cannot disagree.
- `lat.md/architecture.md`: `endPhase` returns a bankrupt run unticked.
- `lat.md/scoring.md#Season orchestration`: `terminalSettlementPosting` calls
  `terminalSettlementPayout` only on the forced-liquidation basis.

## Implementation trace

| Layer | Symbol | Freeze behaviour |
|---|---|---|
| Dispatcher guard | `src/farmbench/runner/dispatcher.ts#invokeToolDispatch` (line 1325) | returns `BANKRUPT` for any call where `isTerminatedCallBlocked(tool)` is true |
| Engine phase advance | `src/farmbench/engine/facade.ts#endPhase` (line 340) | `if (isBankrupt(run.state)) return run;` |
| Terminal settlement posting | `src/farmbench/season/attempt.ts#terminalSettlementPosting` (line 201) | only posts when `basis === 'forced'`; read-only projection at attempt end |
| Forced liquidation settlement | `src/farmbench/engine/scoring.ts#terminalSettlementPayout` (line 1825) | computes the liquidation order, recovery, discharge and payout |
| Insolvency readout | `src/farmbench/tools/registry/finance.ts#get_insolvency_status` | exposes `payoutCents` and `advisoryOnly: true` |

## Fixed-seed `seed: "1"` probe

On the bankrupt seed-1 session, the probe invoked 8 tools and recorded the
state before/after each call:

| Tool | Code | cash Δ | ledger posting Δ | state identity unchanged |
|---|---|---|---|---|
| `plant_field` | `BANKRUPT` | 0 | 0 | yes |
| `sell_spot` | `PHASE_NOT_ALLOWED` | 0 | 0 | yes |
| `repay_operating_line` | `BANKRUPT` | 0 | 0 | yes |
| `pay_payroll` | `BANKRUPT` | 0 | 0 | yes |
| `request_credit` | `BANKRUPT` | 0 | 0 | yes |
| `end_phase` | `BANKRUPT` | 0 | 0 | yes |
| `end_day` | `BANKRUPT` | 0 | 0 | yes |
| `get_advice` (paid, `readOnly: false`) | `BANKRUPT` | 0 | 0 | yes |

No settlement can run because `end_phase` is rejected, so the clock freezes at
the bankrupt tick and Night settlement (where lending/insolvency state is
written) cannot execute again.

`get_insolvency_status` reports the frozen payout readout:
`payoutCents: 17385550`, `recoveredCents: 108000`, `dischargedCents: 108000`,
`remainingDebtCents: 0`, `liquidationOrder: ["cash","equipment","land","livestock","inventory"]`.

## Assessment

- **Works:** the settlement path is frozen at the dispatcher boundary and at
  the engine phase boundary; cash and ledger are untouched by every blocked
  call. `sell_spot`'s `PHASE_NOT_ALLOWED` (before `BANKRUPT`) is a guard-order
  deviation only; the state still did not change.
- **Note:** the payout value from `get_insolvency_status` (17,385,550c) differs
  from the scored terminal NAV (17,398,468c); see F2 in
  [findings-and-fixes.md](findings-and-fixes.md).
- **Evidence class:** `docs-cited` + `source-verified` + `runtime-probed`.

