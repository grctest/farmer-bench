# Co-op capital call and default - entity readiness audit

Entity: the engine-issued co-op capital call and its default path (day-30 issue, three
deferrals, equity write-down, standing hit).

Method: source-only re-audit of current `src/` on 2026-12-13; no tests, dispatcher probes,
live providers or runtime runs were executed.

## Verdict

- Overall: **Partially functional** (technical support), **not established** (economics).
- Technical support: the call is issued by the engine from persisted membership, sized from
  equity, settled once on payment and defaulted once after the deferral cap, with standing
  consequences. The manual scheduling tool is not idempotent with the engine guard, and the
  default debt lives outside the ledger and outside NAV and is only payable in its own year.
- Economic viability: not established. No fixed-seed 365-day run was executed.

## Fixed audit setup

- Seed/ruleset/scenario/horizon: none executed (source-only). Runtime: not re-probed.

## Severity counts

- Critical: 0
- High: 0
- Medium: 3 (COOP-06, COOP-07, COOP-08)
- Low: 0

## Caveats re-checked

- COOP-01 (shadow `coop_capital_call` posts cash on any day): the tool now requires an
  existing scheduled call (engine issue or `schedule_coop_capital_call`) and settles it;
  paying before the due day is allowed but is a real settlement, not a shadow. **Resolved.**
- COOP-02 (`schedule_coop_capital_call` can stack a second call id in one year):
  **partially resolved** - an existing item for the same due year is refused, but the tool
  does not write the engine's year guard, so an early call paid before day 30 lets the
  engine issue the same year id again (COOP-06).
- COOP-03 (no deferral action): **resolved** - `coop_capital_call defer:true`, capped.
- COOP-04 (deferral count/enabling tool unobserved): **resolved** - the tool and the Night
  notices publish the count, cap, due date and enabling tool.
- COOP-05 (day-365 deferral strands a call): **resolved** - deferral arithmetic uses
  absolute days and carries into the next year.

## Deliverables

| File | Stage |
| --- | --- |
| [stage-1-identity-authority.md](stage-1-identity-authority.md) | 1. Identity and authority |
| [stage-2-amount.md](stage-2-amount.md) | 2. Amount |
| [stage-3-deferral.md](stage-3-deferral.md) | 3. Deferral |
| [stage-4-payment.md](stage-4-payment.md) | 4. Payment |
| [stage-5-default.md](stage-5-default.md) | 5. Default |
| [findings-and-fixes.md](findings-and-fixes.md) | Ranked findings with exact fixes and regression scenarios |
| [verification.md](verification.md) | Sources read, commands not run, evidence classes |

## Primary source anchors

- `src/farmbench/engine/coop.ts#COOP_CAPITAL_CALL_PCT`,
  `#COOP_CALL_DEFERRAL_CAP`, `#COOP_CALL_DEFAULT_EQUITY_PCT`,
  `#COOP_CALL_DEFAULT_STANDING_PENALTY`, `#COOP_CALL_DEFERRALS_KEY_PREFIX`.
- `src/farmbench/engine/coop-system.ts#coopCapitalCallTerms`,
  `#scheduleEngineCoopCapitalCall`, `#settleDueCoopCapitalCalls`,
  `#settleOverdueCoopCalls`, `#applyCoopCallDefault`, `#payCoopCall` (tool),
  `#coopCallDebtKey`, `#coopDefaultExposure`, `#scheduleEngineCoopFailure`,
  `#writeDownCoopFailure`.
- `src/farmbench/tools/registry/finance.ts` (`coop_capital_call`,
  `schedule_coop_capital_call`, `pay_coop_call`);
  `src/farmbench/engine/finance/lending-night.ts` (Night order).
