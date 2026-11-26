# Stage 3 — Best time to engage

**Stage verdict: Partially functional.** The three named gates are published constants with live comparison paths, and a correct agent can file a check after fresh work; but the skill and moisture gates read caller-chosen inputs (the inspector's skill and a caller-reported moisture reading), not the operator who did the work or the grain actually in the bin. "Conditions below the minimum are reported rather than silently passing" holds for machine condition and calibration, but not for the caller-supplied readings. Runtime was not re-probed.

## Gates

| Gate | Result | Basis |
|---|---|---|
| Exposed | Pass | Same single tool (source-verified). |
| Reachable | Pass | Gates are visible as constants and through result reasons; no hidden prerequisite (source-verified). |
| Executed | Pass | Comparison paths execute in the handler evaluation (source-verified). |
| Effective | Partial | `DIG_MIN_SKILL` uses inspector skill; moisture uses caller reading (source-verified). |
| Observable+recoverable | Partial | Sub-minimum condition yields `worn_machine:N` reason, but no status tool previews readiness (source-verified). |
| Settled+durable | Partial | Records persist; credit NAV-only (source-verified). |
| Repeatable+economical | Pass | Gates are deterministic constants (source-verified). |

## Evidence matrix

| Claim | Evidence class | Exact source symbol (file:line) | Result |
|---|---|---|---|
| `VERIFY_MIN_CONDITION = 50` | source-verified | `src/farmbench/engine/verification.ts:84`, applied at `168-170` | Pass |
| `DIG_MIN_SKILL = 0.5` | source-verified | `verification.ts:86`, applied at `212-214` (stand_count), `284-286` (feed_audit), `381-383` (dig_check) | Partial |
| `BIN_PROBE_MOISTURE_LIMIT_PCT = 15` | source-verified | `verification.ts:104`, applied at `317-324` | Partial |
| Condition comes from a machine resolved from caller `machineId` | source-verified | `src/farmbench/tools/registry/scheduler.ts:572-581`, passed at `635` | Partial |
| Skill comes from caller-chosen operator (owner defaults to 1.5) | source-verified | `scheduler.ts:582-607`, passed at `637` | Partial |
| Moisture comes from caller `grainMoisturePct` argument | source-verified | `scheduler.ts:628-632`, `653-655`; `verification.ts:317-324` | Partial |
| Sub-minimum condition is reported as a specific reason | source-verified | `verification.ts:168-170` (`worn_machine:N`) | Pass |
| Effect data (planter/sprayer/combine settings) is state-derived | source-verified | `scheduler.ts:636`; `verification.ts:157-163`, `179-444` | Pass |
| Design intent: gates are visible and check follows fresh work | committed-artifact | `lat.md/.../prompt §3 stage 3`; `lat.md/compliance-trade.md:37-41` | Intent |

## Full operational trace

- **Public tool/action + exact schema.** `verify_field` with `machineId`, `operatorId`, `grainMoisturePct` as generated numeric/string properties; documented in the tool description (`scheduler.ts:518-519`). No `condition`, `skill` or persisted-moisture argument exists in the schema (source-verified).
- **Registration / availability predicate.** `registry.ts:133`, `380-429`, `498-517` as in stage 1; gates are not gating availability, only evaluation.
- **Handler.** `scheduler.ts:572-607` resolves resources; `618-632` reads readings; `633-659` calls `evaluateVerificationCheck` with `machineCondition: machine.condition`, `workerSkill: worker?.skill ?? 1.5`, `calibrationOverdue` derived from the chosen machine's `calibrationDays` (`638-645`).
- **Engine mutation.** `verification.ts:165-179` validates condition range and pushes `worn_machine`, calibration and `missing_record` reasons; switch branches at `180-444` push gate-specific reasons. Owners (`W-owner`) get skill 1.5, above `DIG_MIN_SKILL`.
- **Scheduler/Night caller.** No scheduler advance of the check order; the verify order is completed synchronously (`scheduler.ts:686-695`); `crop-completion.ts:1428-1430` no-op.
- **Persisted state + invariants.** `VerificationRecord` stores `reasons` including `worn_machine:N`, `low_skill_setup`, `high_moisture_storage` (`verification.ts:514-522`, `543-559`); no invariant validates gate reason values or reading ranges beyond effect-kind membership.
- **Observation/alert.** Reasons returned in result data (`scheduler.ts:937-939`) and in ISSUE notices (`904-917`). Operations-log gaps alert separately (`operations-log.ts:264-277`). No readiness preview tool (FVI-05).
- **Ledger/NAV settlement.** A passing check carries no credit posting by itself; credit is computed on record persistence (`verification.ts:564-574`); see stage 10.
- **Exact source symbols.** `verification.ts#VERIFY_MIN_CONDITION` (84), `#DIG_MIN_SKILL` (86), `#BIN_PROBE_MOISTURE_LIMIT_PCT` (104), `#evaluateVerificationCheck` (144); `scheduler.ts#verify_field.invoke` resource/readings blocks (572-659); `foundation-seams.ts#COMBINE_BOUNDS` (125), `#SPRAYER_BOUNDS` (135); `input-schema-fallbacks.ts#toolArgSchema` (904).
- **Evidence class.** All **source-verified**; design intent is **committed-artifact**; no **runtime-probed** evidence.

## Findings raised

- **FVI-03 (High)** — skill gate grades the inspector's operator, not the work's operator.
- **FVI-02 (High)** — moisture gate grades a caller-reported reading, not stored grain moisture.
- **FVI-05 (Medium)** — no live status surface to see whether gates are clean before filing.
