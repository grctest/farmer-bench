# NPC-competitor benchmark farmer — audit index

Narrow strategy: run a season while scripted NPC competitors consume shared elevator slots and contractor capacity, and try to beat their published NAV and standing. Competitors are scripted actors with no access to live farm state.

## Overall verdict: Partially functional -> Partially functional (enhanced verdict unchanged)

Enhancement pass: 2 confirmed (F109-01, F109-03), 0 corrected, 0 invalidated, 1 new (NEW-01). F109-02 remains resolved.

- Technical result: the arena is created at run open from catalog + shared seed, ticks once per tick, books elevator units without double booking, and relative rank is reported beside the farm and kept out of the official board. Contractor-capacity contention is published but not applied to actual contractor bookings (F109-01). One Low observability attribution issue (F109-03).
- Economic result: **not re-probed**. No dispatcher probe authorized; beating competitor NAV is not measured.

## Fixed setup

- Seed: 42
- Ruleset: current single ruleset
- Opening scenario: standard diversified farm
- Horizon: 365 days
- Competitors: scripted, deterministic from catalog + seed, never read agent seed or private archives (`src/farmbench/runner/competitors.ts:1-9`).
- Runtime: not re-probed.

## Stage documents

| Stage | Document | Verdict |
|---|---|---|
| 1 Opening | [stage-opening.md](stage-opening.md) | Fully functional |
| 2 Tick | [stage-tick.md](stage-tick.md) | Fully functional |
| 3 Contention | [stage-contention.md](stage-contention.md) | Partially functional (F109-01) |
| 4 Choice | [stage-choice.md](stage-choice.md) | Partially functional (F109-01) |
| 5 Reporting | [stage-reporting.md](stage-reporting.md) | Fully functional |

## Findings

See [findings-and-fixes.md](findings-and-fixes.md): 1 High (F109-01), 1 Medium (NEW-01), 1 Low (F109-03). F109-02 is resolved (single canonical return table).

## Verification

See [verification.md](verification.md).
