# Debt-spiral / bankruptcy farmer audit

Audit of the insolvency path: over-leverage, missed payments, covenants, distress charges, liquidation priority and the terminal bankruptcy check. Expected denials and a terminal failure are passes.

## Overall verdict

**Partially functional.** Credit, covenant, distress and terminal scoring gates are implemented and share one bankruptcy authority, but insolvency-day accrual uses the holding NAV while the glossary names forced liquidation as the insolvency authority (DB-1), and the payable wall drops past-due items (DB-2). Runtime **not re-probed**.

## Technical vs economic result

- Technical: the terminal gate is single-sourced (`bankruptcyReason`) and used by dispatcher and scoring.
- Economic: a farm whose forced-liquidation NAV is negative but holding NAV positive may never accrue `insolventDays`, so it can continue.

## Fixed evidence setup

Seed 42, `realism_v1`, "standard diversified farm", 365 days. Runtime not re-probed.

## Stage index

| Stage | File | Verdict |
| --- | --- | --- |
| Credit gates and covenants | [stage-1-credit-covenants.md](stage-1-credit-covenants.md) | Fully functional |
| Distress and payables | [stage-2-distress-payables.md](stage-2-distress-payables.md) | Partially functional (DB-2) |
| Night settlement ordering | [stage-3-night-settlement.md](stage-3-night-settlement.md) | Fully functional |
| Terminal bankruptcy and liquidation | [stage-4-terminal-bankruptcy.md](stage-4-terminal-bankruptcy.md) | Partially functional (DB-1) |
| Recovery | [stage-5-recovery.md](stage-5-recovery.md) | Fully functional |

Findings: [findings-and-fixes.md](findings-and-fixes.md). Method: [verification.md](verification.md).
