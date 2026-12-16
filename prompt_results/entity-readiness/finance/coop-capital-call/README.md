# Co-op capital call and default — entity readiness audit

Prompt: `prompts/plan-prompt/finance-13-coop-capital-call-and-default.md`. Snapshot `04d291f4c`.

## Verdict

| Axis | Verdict |
|---|---|
| Overall | **Partially functional** |
| Technical support | **Partially functional** — day-30 engine issue, day-44-ish settlement, 10%-of-equity sizing, bounded deferrals, once-only default marker, write-down and debt key are live; the default debt is not a NAV liability and the payment path can restore more equity than was written down, and the Night can default a call early. |
| Economic viability | **Not verifiable** — no authorized fixed-seed run. |

Persona record: seed `1`, default ruleset, standard opening scenario, 365-day horizon. No probe run; runtime **not re-probed**.

## Documents

[stage-1-identity-and-authority.md](stage-1-identity-and-authority.md) · [stage-2-amount.md](stage-2-amount.md) · [stage-3-deferral.md](stage-3-deferral.md) · [stage-4-payment.md](stage-4-payment.md) · [stage-5-default.md](stage-5-default.md) · [findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)

## Key source anchors

`src/farmbench/engine/coop.ts#COOP_CAPITAL_CALL_PCT` (0.1) · `#COOP_CALL_DEFERRAL_CAP` (3) · `#COOP_CALL_DEFAULT_EQUITY_PCT` (0.05) · `src/farmbench/engine/coop-system.ts#scheduleEngineCoopCapitalCall` · `#settleDueCoopCapitalCalls` · `#settleOverdueCoopCalls` · `#applyCoopCallDefault` · `#coopCallDebtKey` · `#coopDefaultExposure` · `#writeDownCoopFailure` · `src/farmbench/tools/registry/finance.ts` (`coop_capital_call`, `schedule_coop_capital_call`).
