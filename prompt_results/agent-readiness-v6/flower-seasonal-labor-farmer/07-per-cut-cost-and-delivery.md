# Stage 7 - Per-cut cost and delivery commitments

Persona: flower seasonal-labor farmer. Seed `--seed 1`, ruleset `standard`, default opening scenario, 365-day horizon. Source-verified only; runtime not re-probed.

## Evidence matrix

| Claim | Evidence class | Exact source symbol | Result |
| --- | --- | --- | --- |
| Each cut carries a real labor charge | source-verified | `src/farmbench/engine/labor.ts#postFlowerCutLabour`; `src/farmbench/engine/crop-completion.ts#applyFlowerHarvestCompletion` (`Flower cut labour` ledger line) | Wage accrual or fallback `labor`/`cash` |
| Per-cut rate is per acre, not per stem | source-verified | `src/farmbench/engine/scheduler/capacity.ts#HAND_HARVEST_LABOUR` (`hoursPerAcre`, `costCentsPerAcre`) | No stem/bunch rate (Low) |
| Hiring cost / wage band / onboarding combine into cut cost | source-verified | `#hiringCostCents`, `#onboardingHoursFactorForWorker`, `#workerSkillFactor` | All reach the cut labour division |
| Direct capacity bounds florist sales | source-verified | `src/farmbench/engine/direct-channels.ts#directCapacityRemaining` | 2,400 bunches/day |
| Standing gates sales | source-verified | `src/farmbench/engine/buyer-standing.ts#buyerStandingBlock`; `#deliveryWindowStandingDelta` | Delivery window affects standing |
| Crew-linked delivery commitment | source-verified (absence) | `src/farmbench/engine/workforce.ts#setStandingDuty` accepts only `CareTask`; delivery is a direct-channel slot, not a duty | F98-01 |
| Short crew produces an actionable alert | source-verified | `src/farmbench/engine/observe-alerts.ts#crewPayRampProjection`; `#domainObservationAlerts` | Pay/ramp projection published |

## Trace

- Public tool/action + schema: `sell_direct`, `get_market_standing`, `manage_workforce`, `get_action_capacity`.
- Registration/availability: markets/workforce.
- Handler: sale and workforce handlers.
- Engine mutation: standing, cash, worker hours.
- Scheduler/Night: duties materialize at Night; standing deltas post.
- Persisted state/invariants: standing 0..100; duties validated.
- Observation/alert: standing, crew ramp projection.
- Ledger/NAV: labour and sale postings.
- Repeatability: each cut and each delivery.

## Gate verdict

Exposed: yes. Reachable: yes. Executed: yes. Effective: partly - delivery has no crew linkage. Observable: yes. Settled: yes. Repeatable: yes.

Stage verdict: partially functional (F98-01); per-cut labor cost is real.
