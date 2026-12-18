# Worker illness and reassignment - audit report

Prompt: `prompts/testing_prompts/04-worker-illness-reassignment-farmer.md`
Output: `prompt_results/testing-readiness/worker-illness-reassignment-farmer/`

## Overall verdict

**PASS WITH FINDINGS (technical)** - the seeded illness path is deterministic, the ill
hand is excluded from assignment, queued work is rebound (not duplicated), and the
absence recovers on a bounded Night clock. The gaps are agent-facing ergonomics
(misleading remedy hints, an incomplete observation type, a notice without a tool or
duration), not economic leaks.

**Economic result:** no leak found. An ill hand simply books zero hours that day
(`labor-system.ts` sets `hoursWorked = 0` when `illness !== undefined`), so no wage is
minted and no ledger entry is posted for the absence. There is no exploit in this
surface; the risk is an agent wasting rounds on a wrong recovery hint.

## Fixed scenario

| Item | Value |
| --- | --- |
| Seed | `1` |
| Ruleset | default single mode (`realism_v1`, 1 m grid, individual livestock) |
| Opening | canonical starting farm (`createRun({seed:'1'})`) plus two hired operator hands `W-A`, `W-B` |
| Horizon | one crop year (365 days, 4 phases); illness is bounded to 2-4 nights |
| Seeded onset | `W-B` on day 169 (`W-A` has no onset in the year) |
| Duration draw | `W-B` onset `daysRemaining: 2` |

## Documents

- [continuity-path.md](continuity-path.md) - step-by-step trace: onset, availability,
  reassignment, recovery, observation and invariants, with evidence class per claim.
- [findings-and-fixes.md](findings-and-fixes.md) - 1 Medium, 6 Low, 3 Info findings with
  exact symbols, fixes and positive/negative regression scenarios.
- [verification.md](verification.md) - what was probed, what was only source-read, and
  the probe commands.

## Method summary

Source-first in `src/farmbench`, then targeted in-process probes driving the real
dispatcher and the real labor Night pass (`createLaborSystem().run`) on the fixed
seed. `bun test` was not used (forbidden). The full 365-day provider loop was not run;
the onset night was reached by running the labor subsystem at the seeded day instead.
