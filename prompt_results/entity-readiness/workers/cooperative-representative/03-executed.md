# Gate: Executed

Superseded by the section-3 stage documents. See [05-assignment-and-delegation.md](05-assignment-and-delegation.md), [07-safety-and-compliance.md](07-safety-and-compliance.md).

`deliver_to_coop`, `join_coop`, `coop_capital_call`, `leave_coop` and `pay_coop_call` are synchronous handlers that mutate persisted state through `sellSpotLot`/`postLedgerEntry`. The Night chain runs `scheduleEngineCoopCapitalCall`, `settleDueCoopCapitalCalls`, `settleOverdueCoopCalls`, `scheduleEngineCoopFailure` and `writeDownCoopFailure` in `settlementSweepsNight`, and `patronageNight` in the finance system. The default path is unreachable (COOP-C1). Evidence class: source-verified. Runtime probe: not performed.
