# Stage 2: Skill gating — routine-procedures-farmer

## Stage verdict

Fully functional

## Scope and gates

| Gate | Current status | Evidence class |
|---|---|---|
| Exposed | Workforce + certification registrations | source-verified |
| Reachable | Hiring/training/certification paths | source-verified |
| Executed | `routineOperatorSkill` derives from state | source-verified |
| Effective | Specialty/certification/qualification gates enforced | source-verified |
| Observable | `SKILL_TOO_LOW` names `train_worker` | source-verified |
| Settled | No charge on rejection | source-verified |
| Repeatable | Skill earned, not caller-asserted | source-verified |

## Trace (source-verified)

Operator skill comes from state (`routineOperatorSkill`), caller `skill` is filtered/ignored, `dehorn`/`castrate` require `routineProcedureQualified`, and `SKILL_TOO_LOW` names `train_worker` — all prior gaps resolved.

## Positive path

A trained, qualified operator is accepted for dehorning.

## Negative / guard path

An under-skilled operator is refused with a real enabling tool and no charge.

## Exact source symbols

- `engine/routine-husbandry.ts#routineOperatorSkill#routineProcedureQualified`
- `engine/workforce.ts#WORKER_SPECIALTIES#setWorkerSpecialty#attemptCertification`
- `tools/livestock/registry-livestock-husbandry.ts:1415`

## Stage finding

- None.

## Evidence labels

All claims above are **source-verified** from a direct current-source read. No **runtime-probed** claim is made; no fixed-seed dispatcher probe was authorized.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. **Fully functional by source** — no still-open finding in `findings-and-fixes.md` maps to this stage. Implementation context: New/relevant symbols: `src/farmbench/engine/livestock-sale-gate.ts#procedureAdjustedSaleCents`, `src/farmbench/engine/livestock-welfare.ts#procedureSaleMultiplier`.
Changed files: `src/farmbench/engine/livestock-welfare.ts`, `src/farmbench/engine/livestock-sale-gate.ts`, `src/farmbench/tools/livestock/registry-livestock.ts`, `src/farmbench/tools/input-schema-fallbacks.ts`. Historical stage analysis above is retained; no runtime probe was run.
