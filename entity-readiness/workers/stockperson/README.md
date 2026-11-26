# Stockperson entity readiness — FarmBench audit index

Scope: the single `stockperson` production specialty (label "Stock handling and health", `minSkill 0.5`) as a hired worker capability, not a role string, not a herd-health strategy, not a whole-farm season. Worker home life, family, housing and off-duty time are out of scope; `night_work` is a work-exposure attribute only.

## Verdicts

- **Overall: Partially functional.**
- **Technical support: Partially functional.** The specialty is defined, assignable, persists, and has real (partial) operational effect through chore grading and invasive-procedure gating, but two advertised enabling mechanisms are absent or non-binding and one recovery path is broken.
- **Economic result: Not verifiable.** No runtime probe was authorized; the published scripted reference driver never exercises the stockperson specialty, so no fixed-seed profitability evidence exists for this entity.

## Finding counts

Critical 0, High 5, Medium 4, Low 3.

Top findings: `SP-01` (no `stockperson` mapping in `SPECIALTY_FOR_OPERATION`, no stock work-order operations), `SP-02` (missing specialty is only a quality penalty, not a blocking gate), `SP-03` (failed critical health review is unrecoverable but advertised as recoverable), `SP-04` (caller-controlled FEC readings override persisted diagnostics in drench decisions), `SP-12` (core stock-health tools never bind a worker/specialty).

## Stage documents

| Stage | File | Verdict |
|---|---|---|
| 1. Identity, definition, assignment | [stage-01-identity-specialty-assignment.md](stage-01-identity-specialty-assignment.md) | Partially functional |
| 2. Best/worst assignment and conditions | [stage-02-assignment-conditions.md](stage-02-assignment-conditions.md) | Partially functional |
| 3. Skills, certifications, training | [stage-03-skills-certifications-training.md](stage-03-skills-certifications-training.md) | Partially functional |
| 4. Scheduling, capacity, duties | [stage-04-scheduling-capacity-duties.md](stage-04-scheduling-capacity-duties.md) | Partially functional |
| 5. Task assignment and review/delegation | [stage-05-task-assignment-delegation.md](stage-05-task-assignment-delegation.md) | Partially functional |
| 6. Payroll, morale, retention | [stage-06-payroll-morale-retention.md](stage-06-payroll-morale-retention.md) | Fully functional (technical); economics not verifiable |
| 7. Safety, PPE and health | [stage-07-safety-ppe-health.md](stage-07-safety-ppe-health.md) | Partially functional |
| 8. Performance, coaching, autonomy | [stage-08-performance-coaching-autonomy.md](stage-08-performance-coaching-autonomy.md) | Partially functional |
| 9. Duties and system interactions | [stage-09-duties-interactions.md](stage-09-duties-interactions.md) | Partially functional |
| 10. Failure modes | [stage-10-failure-modes.md](stage-10-failure-modes.md) | Partially functional |
| 11. Observation and next enabling tool | [stage-11-observation-next-tool.md](stage-11-observation-next-tool.md) | Partially functional |
| 12. Economics, invariants, repeatability | [stage-12-economics-invariants-repeatability.md](stage-12-economics-invariants-repeatability.md) | Not verifiable |

## Supporting documents

- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings with exact fixes and positive/negative regression scenarios.
- [verification.md](verification.md) — evidence labels, trace chain, check coverage and what was deliberately not probed.

## Evidence conventions

Every material claim is labelled **source-verified** (current `src/` read during this audit), **committed-artifact** (dated published file, not proof of today's behavior), **runtime-probed** (none in this audit), or **historical** (prior report/design doc). No runtime success is claimed from source-only work. Seed/ruleset/scenario/horizon for the only cited committed artifact: `docs/reference/scripted-year-baseline.json`, `standard` ruleset, canonical opening, 365-day horizon, `scripted_farm_year` driver, seeds 1–3; that driver does not call `manage_workforce`, so it provides no stockperson evidence.
