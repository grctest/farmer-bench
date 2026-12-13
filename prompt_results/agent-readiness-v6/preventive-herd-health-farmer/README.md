# Preventive herd-health farmer (preventive-medicine veterinarian) - agent-readiness v6 re-audit

Persona: an agent whose edge is scheduled care - vaccinations, pregnancy checks, lameness scoring, faecal egg counts and somatic-cell tests run on time behind a working vaccine cold chain.

Fixed setup for every claim: seed `42`, ruleset `realism_v1`, opening scenario "standard diversified farm" (`buildStartingState`), horizon 365 days. No fixed-seed dispatcher probe was authorized, so runtime behavior is **not re-probed**; claims are **source-verified**, **committed-artifact** or **historical**, as labeled.

## Overall verdict: Partially functional

- **Technical support: Partially functional.** The programme loop is wired: tasks are scheduled for free, diagnostics are paid and skill-gated with caller skill ignored, results persist on the herd programme, vaccination routes through `vaccinateHerd` and feeds the Night disease-introduction multiplier, the fridge warms during outages and lowers `vaccineEfficacy`, and overdue work raises alerts with an enabling tool. Material defects remain: the provider schema for `manage_herd_work` cannot name a session kind and `husbandry_task` cannot name its task; three of four diagnostic results have no consumer; a vaccine dose inside the minimum interval is silently skipped while still charged; cold-chain damage never recovers; and rescheduling resets the interval gate.
- **Economic result: Not established.** No 365-day run was executed. Scheduled-care costs are small (vaccinate 2,500c, preg 1,800c, lameness 900c, FEC 1,200c, SCC 800c) against a 0.02-base annual disease risk halved at best by full coverage, but the season-level payoff was not measured.

## Index

| Document | Scope |
| --- | --- |
| [01-orientation.md](./01-orientation.md) | Stage 1: orientation reads |
| [02-scheduling.md](./02-scheduling.md) | Stage 2: preventive programme scheduling |
| [03-diagnostics.md](./03-diagnostics.md) | Stage 3: diagnostics and result consumers |
| [04-vaccination.md](./04-vaccination.md) | Stage 4: vaccination routing |
| [05-cold-chain.md](./05-cold-chain.md) | Stage 5: vaccine cold chain |
| [06-coverage.md](./06-coverage.md) | Stage 6: programme coverage and disease risk |
| [07-profit.md](./07-profit.md) | Stage 7: profit and repeatability |
| [findings-and-fixes.md](./findings-and-fixes.md) | Ranked findings with fixes and regression scenarios |
| [verification.md](./verification.md) | Source map, evidence classes, limitations |

Finding counts (this re-audit): **Critical 0, High 1, Medium 6, Low 6**.

## Prior-audit state

PHH-8 and PHH-11 are preserved and re-verified as open (Low). PHH-6 (`taskIsDue` gate) and PHH-4 (`routineOperatorSkill` replaces caller skill) are confirmed resolved in current source (`herd-health-programme.ts:245-259`, `registry/herd-health.ts:91-93`). `advanceHerdWorkNight` is confirmed Night-live from `runNightDomainPasses` (`labor-system.ts`).
