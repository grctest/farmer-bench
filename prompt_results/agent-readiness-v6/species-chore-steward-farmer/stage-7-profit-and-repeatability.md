# Stage 7 - Profit and repeatability

Goal: repeated daily/interval chores across 365 days, egg/litter/health/care
effects reaching cash or NAV, duplicate same-day calls failing safely, and
technical support reported separately from economics.

## Evidence matrix

| Gate | Result | Evidence |
| --- | --- | --- |
| Exposed | Pass | Same tool surface |
| Reachable | Pass | Chores are affordable at typical opening cash; `INSUFFICIENT_FUNDS` otherwise |
| Executed | Pass | Repeat stamps and guards |
| Effective | Partial | Egg lots are saleable inventory; health/litter feed production; cash only decreases on chore cost |
| Observable/recoverable | Pass | Alerts and status |
| Settled/durable | Pass | Ledger posts once per chore; inventory persists |
| Repeatable/economical | Not verifiable | No fixed-seed 365-day run executed |

## Trace

- Daily `collect_eggs` creates an egg lot valued `dozens * EGG_CENTS_PER_DOZEN`
  (`species-husbandry.ts:424`; `automation-effects.ts:52`), which is a
  potential cash inflow through the egg sale outlet.
- Interval chores (`check_brooder` 7d, `manage_litter` 14d, `hoof_check` 60d,
  `parasite_check` 45d, `walk_guardian_dogs` 7d) are cash outlays with health
  deltas (`species-husbandry.ts:177-241`).
- Same-day duplicate rejection: `PRECONDITION_FAILED` (`:296-311`,
  `:347-352`).
- Ledger: one balanced entry per successful chore (`:538-554`).
- Technical support: **supported** for poultry/ruminant; guardian walk
  protected only after assignment.
- Economic viability: **not established**. No runtime probe was authorized,
  and chore costs are deterministic while egg revenue depends on flock
  productivity and price. Source arithmetic cannot prove the persona
  profitable.

## Notes

- Because `collect_eggs` draws persisted units that the Night floor-egg pass
  can degrade, a steward who skips a day loses units before collection. That
  is intended pressure but makes economic claims seed- and discipline-
  dependent.
