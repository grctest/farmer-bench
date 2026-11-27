# Flower cutting crew — audit index

Overall verdict: **Not functional**. Technical support: the crewed flower cut has no specialty and no per-cut hours (Critical/High, source-verified). Economics: not verifiable — no fixed-seed 365-day probe was run and owner labour is costed at zero.

Seed `farmbench-audit-052`; ruleset `standard`; opening `buildStartingState(catalog) default opening, day 1 morning`; horizon 365 days / 1460 phase ticks.

## Stage documents

- [Stage 1: Identity, hiring and discovery](stage-01-identity-hiring-and-discovery.md)
- [Stage 2: Qualification for a flower cut](stage-02-qualification-for-a-flower-cut.md)
- [Stage 3: Availability, no-shows and reliability](stage-03-availability-no-shows-and-reliability.md)
- [Stage 4: Per-cut hours and the work-order binding](stage-04-per-cut-hours-and-the-work-order-binding.md)
- [Stage 5: Fatigue, recovery and overtime](stage-05-fatigue-recovery-and-overtime.md)
- [Stage 6: PPE, heat and safety](stage-06-ppe-heat-and-safety.md)
- [Stage 7: Cost posting: wages and owner labour](stage-07-cost-posting-wages-and-owner-labour.md)
- [Stage 8: Task assignment, delegation and observation](stage-08-task-assignment-delegation-and-observation.md)
- [Stage 9: Interaction with the crop and implement](stage-09-interaction-with-the-crop-and-implement.md)
- [Stage 10: Failure modes and recovery](stage-10-failure-modes-and-recovery.md)
- [Stage 11: Profit, invariants and repeatability](stage-11-profit-invariants-and-repeatability.md)

## Ranked findings

- **Critical F-01** — A flower cut books no per-cut hours and has no cut-rate derivation
- **High F-02** — No flower-cutting specialty or operation mapping
- **High F-03** — Owner labour is posted at zero hours at Night
- **High F-04** — No standing-duty or task kind for a flower cut
- **Medium F-05** — PPE and heat safety are live but not flower-cut specific
- **Low F-06** — Flower cut completion uses generic observation bandwidth rather than crew hours

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
