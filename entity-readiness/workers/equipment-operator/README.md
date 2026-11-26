# EO-AUDIT — Equipment operator (`operator`) individual-entity audit

## Verdicts

- **Overall: Partially functional.** The hired operator is a real, persisted working-capacity entity with live hire, certification, scheduling, fatigue, injury, payroll and NAV paths. Several advertised mechanics are absent from the primary work-order loop or are mislabeled, so the entity-day is not fully functional end to end.
- **Technical support: Partially functional.** Core gates (fatigue/injury, spray cert pair, CDL/exemption, skill floors, spend authority) are enforced at activation *and* re-checked by the scheduler; hire/payroll/injury/cert mutations post ledger entries and survive ticks. No-show, nightly-fatigue reset, specialty min-skill enforcement and the advertised exhaustion recovery path are not live on the work-order path.
- **Economic viability: Not verifiable.** Source-only audit; no dispatcher probe was run, no seed was replayed, and no operator-specific profitability was measured. The published scripted reference is not an operator-isolated result, and unpaid operator wages are omitted from NAV liabilities (EO-02), so no profitability claim is made.

## Audit frame (evidence labels)

- Seed: **not probed**. Ruleset: `standard` (default per root `README.md:11-14`). Opening scenario: `standard` / `CANONICAL_OPENING_ID` (`src/farmbench/engine/state/opening-scenarios.ts:23`), owner-only with no hired hands. Horizon: 365 days / 1460 ticks (`src/farmbench/core/calendar.ts`, `lat.md/core-primitives.md:29`).
- Evidence classes used: **source-verified** (read directly from current `src/`), **committed-artifact** (root `README.md`, `CHANGELOG.md`, `lat.md/*.md`, `docs/reference` claims — dated evidence only), **historical** (prior `agent-readiness*` reports, used for ID/probe preservation only).
- No `runtime-probed` claims. Dispatcher probes were not authorized; `bun test`, the full check chain and live providers were not run.

## Index

| Stage | Document | Stage verdict |
|---|---|---|
| 1 | [stage-01-identity-role-and-hire.md](stage-01-identity-role-and-hire.md) | Partially functional |
| 2 | [stage-02-best-and-worst-assignment.md](stage-02-best-and-worst-assignment.md) | Partially functional |
| 3 | [stage-03-skills-certifications-training.md](stage-03-skills-certifications-training.md) | Fully functional |
| 4 | [stage-04-scheduling-capacity-fatigue.md](stage-04-scheduling-capacity-fatigue.md) | Partially functional |
| 5 | [stage-05-task-assignment-review-delegation.md](stage-05-task-assignment-review-delegation.md) | Fully functional |
| 6 | [stage-06-payroll-morale-retention.md](stage-06-payroll-morale-retention.md) | Partially functional |
| 7 | [stage-07-safety-ppe-health.md](stage-07-safety-ppe-health.md) | Partially functional |
| 8 | [stage-08-performance-coaching-autonomy.md](stage-08-performance-coaching-autonomy.md) | Fully functional |
| 9 | [stage-09-duties-cross-domain-interaction.md](stage-09-duties-cross-domain-interaction.md) | Partially functional |
| 10 | [stage-10-failure-modes.md](stage-10-failure-modes.md) | Partially functional |
| 11 | [stage-11-observation-and-next-tool.md](stage-11-observation-and-next-tool.md) | Partially functional |
| 12 | [stage-12-economics-invariants-repeatability.md](stage-12-economics-invariants-repeatability.md) | Not verifiable (source establishes defects only) |
| — | [findings-and-fixes.md](findings-and-fixes.md) | 0 Critical / 3 High / 6 Medium / 3 Low |
| — | [verification.md](verification.md) | Source-first trace coverage |

## Scope guardrail

Workers are strictly working capacity: they arrive on time and disappear at day end. Housing, family, off-duty time and off-farm life are out of scope except where a stored `housing` flag is read by morale. Contractor hauling is distinct from operator hauling and is only referenced where a gate is shared.
