# Stage 7 - Profit and repeatability

Persona reconciles a complete-programme season against a deliberate-gap season. Fixed setup: seed `42`, `realism_v1`, "standard diversified farm", 365-day horizon. **No 365-day run was executed**, so the economic result is *not established by a run*; the arithmetic is source-derived (source-verified arithmetic).

## Cash and NAV channels

| Channel | Where it posts | Sign |
| --- | --- | --- |
| Programme diagnostics/vaccination | `veterinary`/`cash` at `herd-health-programme.ts:364-380` (2,500 / 1,800 / 900 / 1,200 / 800c) | cash out |
| Husbandry care (incl. vaccinate) | `payCost` + bound-crew wages (`animal-care.ts:544-580`) | cash out |
| Vet visit | `veterinary`/`cash` 8,000c x reputation (`call-vet.ts:44-68`) | cash out |
| Herd-work sessions | `labor`/`cash` at booking (`herd-work.ts:314-330`) plus chore overtime | cash out |
| Disease | within-herd incidence lowers production/health and can quarantine; sale blocked; herd value falls | indirect loss |
| Vaccination | lowers introduction by `(1 - coverage)` and incidence | avoided loss |
| Programme coverage | introduction multiplier `1 - share*0.5` | avoided loss |
| Cold-chain loss | permanent efficacy loss after outages | avoided loss lost |
| NAV | herd `valueCents`; treatment withdrawals can dump milk | indirect |

## Source arithmetic

- Base annual introduction risk per herd is `0.02 * housingRisk(0.4 range / 1 confined) * (0.5 + density)`. At density 1 confined that is 0.03/year; full programme coverage halves it to 0.015, and a fully efficacious vaccination multiplies by `(1 - coverage)` again.
- A complete programme for one herd costs roughly `2,500 (vaccinate) + 1,800*6 (preg every 60 d) + 900*12 (lameness) + 1,200*4 (FEC) + 800*12 (SCC)` over a year if every due task is run: on the order of 40,000c - far above the ~0.015 annual-risk reduction's expected value unless a herd is large and a disease loss is big.
- The 365-day horizon allows exactly one vaccination cycle (interval 365) and several preg/lameness/SCC cycles; the disease-risk reduction is therefore measurable in principle but small in expectation.

## Repeatability

- Programme tasks repeat on their interval, capped at 12 per herd, and are rescheduled by the same tool (PHH-17 resets the interval).
- Herd-work sessions are bounded (24 retained, completed ones pruned), and the fridge persists.
- Guard paths: `UNKNOWN_HERD`, `UNKNOWN_TASK`, `SKILL_TOO_LOW`, `CERT_REQUIRED`, `TASK_NOT_DUE`, `INSUFFICIENT_FUNDS`, `OPERATOR_NOT_QUALIFIED`, `RECORD_CAP_EXCEEDED`, `NOT_YET_DUE`, `CAPACITY_EXCEEDED` all fail without partial writes.
- A deliberate-gap season is cheaper in cash but carries the higher introduction risk and no care stamps (neglect penalties via `herdIsNeglected`).

## Ruleset split: `standard` vs `realism_v1`

The programme, diagnostic, vaccination, disease and cold-chain paths read no ruleset flag in the files reviewed. The `realism_v1`-weighted differences are outside this persona's lens (machinery upkeep/odometer, `machinery-system.ts:446-449`).

## Verdict

- **Technical support: Partially functional** (see README).
- **Economic result: Not established.** The programme is live but its per-year cash cost plausibly exceeds the expected disease-loss it prevents for small herds; only a fixed-seed 365-day comparison run can settle it.
