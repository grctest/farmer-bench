# FSA insolvency-recovery farmer - agent-readiness audit

Source-only audit of FarmBench for the narrow strategy: drive the farm to
insolvency and settle FSA payment priority, liquidation, debt discharge and a
terminal recovery once. Runtime behavior was **not re-probed**; all claims are
**source-verified** unless labelled otherwise.

## Audit frame (declared, not executed)

- Seed: `farmbench-audit-121` (fixed audit frame; no run executed)
- Ruleset: `standard`
- Opening scenario: standard opening farm
- Horizon: 365 days
- Insolvency trigger: not reached in this audit (no run executed). The
  documented trigger conditions are `loan_default`, `payment_failure_cascade`,
  `insolvent` after three negative-NAV days, or `persistent_negative_cash`.

## Index

| Document | Section-3 stage | Verdict |
| --- | --- | --- |
| [01-trigger.md](01-trigger.md) | Trigger | Fully functional |
| [02-priority.md](02-priority.md) | Priority | Partially functional |
| [03-recovery.md](03-recovery.md) | Recovery | Fully functional (read-only reach) |
| [04-discharge.md](04-discharge.md) | Discharge | Partially functional |
| [05-freeze.md](05-freeze.md) | Freeze | Fully functional |
| [findings-and-fixes.md](findings-and-fixes.md) | Ranked findings | FSA-01, FSA-02 (Medium); FSA-03 (Low) |
| [verification.md](verification.md) | Method, evidence, limits | - |

## Overall verdict

**Partially functional.** The bankruptcy trigger, recovery computation, the
read-only status tool and the post-terminal freeze are live. The strategy is
still not agent-operable: no provider-visible tool runs the settlement (FSA-01),
and the documented secured/FSA/unsecured claim priority is actually an
asset-type liquidation order (FSA-02).

## Prior finding (FSA-01)

The prompt records FSA-01 open: the four helpers have no provider-visible tool
(only the harness `terminalSettlementPosting`). Current source confirms it:
`get_insolvency_status` (`src/farmbench/tools/registry/finance.ts:1654-1700`) is
read-only (`readOnly: true`, `advisoryOnly: true`) and the only caller of
`terminalSettlementPayout` that posts is `src/farmbench/season/attempt.ts:155-190`
in the season attempt manifest. Reproduced at the current owner.
