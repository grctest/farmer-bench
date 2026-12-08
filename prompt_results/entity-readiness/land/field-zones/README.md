# field zones (spatial sub-field truth) — entity readiness audit

Audit of one field's `zones` model (1–6 management zones, each with its own soil
and yield potential) in FarmBench.

## Verdict

**Overall: Partially functional.** -> **Partially functional** (unchanged
verdict; enhancement pass adds NEW-01, a High NAV double-count, and corrects
ZONE-F03's target symbol).

- **Technical support:** zones can be sampled or planned through the
  `management_zones` tool, are bounded and asserted, persist `zones`/`zoneSoils`/
  `zoneHistories`, reach NAV through `zoneCropValues`, are observable through
  `zoneBriefingAlerts`/`get_zone_detail`/`get_zone_alerts`, and feed
  per-zone spray blocking and harvest history. `standard` runs stay
  bit-identical because zone readers return null/empty when zone keys are
  absent.
- **Economic result:** not established. Per-zone history resolution is lossy at
  the field roll-up (ZONE-F03) and some exported history/parity helpers are
  unwired (ZONE-F01/F02); no fixed-seed run was executed.

Runtime behaviour was **not re-probed**.

## Fixed evidence setup

- Seed `42`, ruleset `realism_v1` (with `standard` comparison), cell size 5 m,
  opening scenario `standard diversified farm`, horizon 365 days.

## Stage documents

| Document | Section-3 stages |
|---|---|
| [stage-01-identity-commit.md](stage-01-identity-commit.md) | 1–2 |
| [stage-02-lease-soil-condition-history.md](stage-02-lease-soil-condition-history.md) | 3–6 |
| [stage-03-zones-workorders-observation.md](stage-03-zones-workorders-observation.md) | 7, 9, 10 |
| [stage-04-drainage-settlement-nav.md](stage-04-drainage-settlement-nav.md) | 8, 11 |
| [stage-05-profit-invariants.md](stage-05-profit-invariants.md) | 12 |

## Findings

- [findings-and-fixes.md](findings-and-fixes.md) — 0 Critical / 0 High / 1 Medium / 3 Low
  -> 0 Critical / 1 High / 1 Medium / 3 Low
- [verification.md](verification.md)

## Enhancement pass

Re-verification against current `src/farmbench`: confirmed 3, corrected 1
(ZONE-F03), invalidated 0, superseded 0, needs-runtime 0, new 1 (NEW-01). See
[findings-and-fixes.md](findings-and-fixes.md) and
[verification.md](verification.md).
