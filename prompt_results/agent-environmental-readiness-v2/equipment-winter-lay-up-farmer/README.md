# Equipment winter-lay-up farmer — audit index

Environmental-lens audit of FarmBench for winter storage of idle equipment over a full 365-day season.
Fixed evidence setup: seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days.
Runtime **not re-probed**.

## Overall verdict

**Partially functional -> Partially functional (unchanged).** Enhancement pass: confirmed 5, corrected 2, invalidated 0, new 1.

Lay-up is a real, bidirectional, priced mechanic: `lay_up_machine` and
`unlay_machine` both exist, the Night pass stores idle machines, cover protects them from cold-soak, and a
laid-up machine is refused at dispatch. The economic and control story is weak: the automatic Night pass spends
8,500c per idle machine with no cash guard and no opt-out, overflow beyond the shed's 15-implement capacity is
silently left exposed, and cold damage is capped and decaying.

## Technical result

- `applyMachineLayUp` (private), `MACHINE_LAY_UP_COST_CENTS`, `MACHINE_LAY_UP_NOTICE`, `layUpCoverActive`,
  `layUpProtectionActive`, `applyMachineColdExposure` all exist and run in the standard machinery Night pass.
- `lay_up_machine` and `unlay_machine` are registered tools with cash checks and dry-run previews.
- `MACHINE_LAID_UP` is a dispatch refusal; `MACHINE_LAID_UP` alerts name `unlay_machine`.

## Economic result

- Cost is a balanced 8,500c repairs/cash posting on both lay-up and un-lay.
- Cold exposure avoided by lay-up is worth far more than 8,500c per night for most machines, so storage pays.
- Automatic storage is unbudgeted and can push cash negative; the round trip to use a machine in winter is
  17,000c.

## Stage documents

| Stage | Document | Verdict |
|---|---|---|
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Functional, partial fields |
| 2 Deadline | [stage-2-deadline.md](stage-2-deadline.md) | Partially functional |
| 3 Lay-up action | [stage-3-lay-up-action.md](stage-3-lay-up-action.md) | Functional |
| 4 Enforcement | [stage-4-enforcement.md](stage-4-enforcement.md) | Functional |
| 5 Cold exposure | [stage-5-cold-exposure.md](stage-5-cold-exposure.md) | Functional, bounded |
| 6 Cost and NAV | [stage-6-cost-and-nav.md](stage-6-cost-and-nav.md) | Partially functional |
| 7 Profit | [stage-7-profit.md](stage-7-profit.md) | Not verifiable |

## Findings

See [findings-and-fixes.md](findings-and-fixes.md): 1 High, 4 Medium, 2 Low (original) -> 1 High, 4 Medium, 3 Low after the enhancement pass.

## Verification

See [verification.md](verification.md).
