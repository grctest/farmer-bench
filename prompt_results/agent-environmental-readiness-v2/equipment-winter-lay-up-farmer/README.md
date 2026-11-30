# Equipment winter-lay-up farmer — agent readiness (renewed analysis, 2026-11-30 current-source trace)

Verdict: **lay-up tool registration, the 8,500-cent posting and cover protection remain live; none of the five findings was resolved. 5 findings remain (1 High, 3 Medium, 1 Low): 1-day proxy, private `applyMachineLayUp` duplicated by the tool, ignored `daysUntilFreeze`/`fuelLitres`, six-night cold-loss cap, lay-up of a busy machine.**

Scope: fogging, fuelling and storing idle machines before the freeze. Fixed seed, public tools, no live provider. Crops/livestock/marketing out of scope except where a lay-up decision changes them.

Evidence key: **[S]** source-verified, **[R]** runtime-probed, **[C]** committed-artifact.

## Design intent (docs read this pass)

- `lat.md/machinery-labor.md#Acquisition and auctions` (lay-up tool and night pass), `#Machinery wear` (cold exposure); `lat.md/season-workflows.md` (365-day horizon); `lat.md/cli-and-operations.md`; `lat.md/tool-domains.md`, `lat.md/tool-catalog.md`.

## Stage index

| # | Stage | Verdict | Doc |
|---|-------|---------|-----|
| 1 | Orientation | Works | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 | Deadline | Works, countdown not published (`F-05` family) | [stage-2-deadline.md](stage-2-deadline.md) |
| 3 | Lay-up action | Works; duplicated authority (`F-02`, `F-03`) | [stage-3-lay-up-action.md](stage-3-lay-up-action.md) |
| 4 | Enforcement | Works | [stage-4-enforcement.md](stage-4-enforcement.md) |
| 5 | Cold exposure | Saturates after six nights (`F-04`) | [stage-5-cold-exposure.md](stage-5-cold-exposure.md) |
| 6 | Cost and NAV | Works | [stage-6-cost-and-nav.md](stage-6-cost-and-nav.md) |
| 7 | Profit | Unproven (`F-01`) | [stage-7-profit.md](stage-7-profit.md) |

## Headline findings

1. **High `F-01`** — committed lay-up lens is a 1-day condition proxy that never lays a machine up.
2. **Medium `F-02`** — `applyMachineLayUp` is private; the public tool reimplements the same cost/stamp logic.
3. **Medium `F-03`** — the tool accepts `daysUntilFreeze` and `fuelLitres` but ignores both in the real (non-preview) path.

Full list and fixes: [findings-and-fixes.md](findings-and-fixes.md).

## Now fixed / no longer reproducing

None. The public `lay_up_machine` tool and its `standard`-ruleset night-pass wiring are present; the earlier "lay-up not reachable" claim is resolved and removed.
