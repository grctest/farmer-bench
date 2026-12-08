# FSA insolvency-recovery farmer audit

Narrow strategy: drive the farm to insolvency and let the season settle FSA payment priority, liquidation, debt discharge and a terminal recovery once.

Fixed evidence setup: seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days. Runtime: **not re-probed** (no dispatcher probe authorized). Evidence is source-verified unless labelled otherwise.

## Overall verdict

**Partially functional -> Partially functional** (unchanged by the enhancement pass).

- Technical support: the trigger, priority, recovery computation, freeze and read-only disclosure exist and are wired. The terminal settlement is computed and recorded in the attempt manifest but is **never applied** to the farm state or ledger, and debt discharge is analytic only.
- Economic result: **not established** (no runtime probe; a source-only audit cannot prove a dispatcher path succeeds or that the strategy is profitable).

### Enhancement pass

Re-verified against current source: 4 confirmed / 0 corrected / 0 invalidated / 0 new (FSA-01, FSA-02, FSA-03, FSA-04). The settlement is still manifest-only (`attempt.ts:155-187`, `554-572`) and discharge is still purely analytic (`fsa.ts:229-244`). Runtime not re-probed.

## Stage index

| Stage | Document | Result |
| --- | --- | --- |
| 1. Trigger | [stage-trigger.md](stage-trigger.md) | Fully functional (source) |
| 2. Priority | [stage-priority.md](stage-priority.md) | Fully functional (source) |
| 3. Recovery | [stage-recovery.md](stage-recovery.md) | Partially functional |
| 4. Discharge | [stage-discharge.md](stage-discharge.md) | Partially functional |
| 5. Freeze | [stage-freeze.md](stage-freeze.md) | Fully functional (source) |

## Findings

See [findings-and-fixes.md](findings-and-fixes.md): 1 High, 1 Medium, 2 Low.

## Verification

See [verification.md](verification.md) for queries, what was and was not verified, and evidence summary.
