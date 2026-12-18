# Stage 12 — Economics, invariants and repeatability

Persona/seed: co-op representative, `farmbench-audit-coop-01`, `standard`, default opening farm, 365-day/4-phase horizon. Method: source-only; no runtime probe.

## Requirement

Reconcile a fixed-seed 365-day run through equity, capital calls, patronage, delivery premiums and default penalties into `postLedgerEntry`, `scoreFarmRun` and `assertStateInvariants`. Repeat a second season to prove standing/equity/call history durability and safe guard paths. Report technical support and economic viability separately; do not infer relationship profitability from the scripted reference or one seed.

## Gate assessment

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass (structure) | source-verified |
| Effective | Pass | source-verified |
| Observable and recoverable | Pass | source-verified |
| Settled and durable | Source-supported, runtime not re-probed | source-verified |
| Repeatable and economical | Not verifiable at runtime | no probe by instruction |

## End-to-end reconciliation (source-derived)

- **Equity inflows.** `join_coop` posts `COOP_MEMBERSHIP_SHARE_CENTS(100_000)×shares` to `coop_equity`/`cash`; `coop_capital_call`/`settleDueCoopCapitalCalls` post `capitalCallCents(equity, 0.1)`; `pay_coop_call` restores the defaulted write-down; `deliver_to_coop` and `patronageNight` post equity patronage at 50% of `5c × conformingBu`.
- **Equity outflows.** `applyCoopCallDefault` (5% write-down), `writeDownCoopFailure` (full `coop_equity` balance cleared), `leave_coop` (full forfeiture) — each posts `losses`/`coop_equity`.
- **Cash/receivables.** Sale revenue via `sellSpotLot`; cash patronage via `coop_patronage`; call defences via `cash`; default unpaid remainder via `accounts_payable`; `settleDefaultedCoopCallPayables` clears once debt is restored.
- **NAV/score.** `scoring.ts#defaultPricers.coopEquity = coopEquityValueCents(equity, 15% haircut)`, folded into `computeNav` and `scoreFarmRun` (bucket `coop`; liquidation basis par `coop: 1`).
- **Invariants.** `assertCoopState` enforces `coop.equityCents === accountBalanceCents(ledger,'coop_equity')`, `patronizedBushels ≤ deliveredBushels`, ≤1 `COOP_PATRONAGE` notice/year, valid year-keyed default markers and matched payable markers/balances; `assertLedgerBalanced` runs on every state check; dispatcher commits only after both.
- **Year boundary / second season.** All co-op state lives in `FarmState.extendedSystems.coop`, `programsState.funds/applications`, `scheduled` and `neighbours[].standing`/`reputation`; no code resets these at year rollover. `coopDaysSinceDeparture` computes a 365-day-year delta; `coopCallDebtKey` is constant and `#consolidateLegacyCoopCallDebt` folds legacy year-keyed debt — so call history and debt carry forward (COOP-M5 resolved). `scheduleEngineCoopCapitalCall`/`scheduleEngineCoopFailure` use year-derived once keys, so a second season cannot replay a prior year's call/failure.
- **Guard paths.** All mutation tools reject with specific codes and unchanged state; dispatched handler exceptions are classified, invariant failures become `VALIDATION_ERROR`, and result codes must be registered or the envelope becomes `HARNESS_ERROR`. No money-mint path was found: equity writes always mirror a balanced ledger posting.

## Evidence matrix

| Claim | Class | Source | Result |
|---|---|---|---|
| All co-op money flows post through ledger | source-verified | `postLedgerEntry` in every co-op handler/system function | Confirmed |
| NAV/score includes equity | source-verified | `scoring.ts#defaultPricers.coopEquity` | Confirmed |
| Invariants reconcile state & ledger | source-verified | `invariants.ts#assertCoopState`, `#assertLedgerBalanced` | Confirmed |
| Second-season durability | source-verified | field persistence + no reset code + constant debt key | Source-supported; runtime not re-probed |
| Guard paths fail safely | source-verified | early returns, dispatcher rejection, invariant gate | Confirmed (structure) |
| Technical support | source-verified | above | Partially functional |
| Economic viability / profitability | — | one seed, no runtime probe, scripted reference not evidence of this relationship | Not established |

## Findings

- COOP-N1 (Low) — year-end patronage path unreachable (affects which Night books co-op cash, not the once-only total).
- COOP-L2 (Low) — reported premium/price differ from settled amounts (reconciliation readout drift).
- Resolved: COOP-M5 (year-boundary defaulted-call debt).

## Verdict

**Not verifiable at runtime** for the full 365-day/second-season claim (probe forbidden); source structure supports the loop and invariants, and establishes no money-mint. Economic viability is **not established**.
