# Stage 6 — Programs and filings (v4)

**Works.** `apply_grant` uses the engine `FSA_ENROLMENT_DEADLINE_DAY` (day 30) with no local duplicate (`src/farmbench/tools/registry/programs.ts:21,539,543`); EQIP/CSP route through the shared `evaluateExtendedProgram` gate so `PRACTICE_BEFORE_APPROVAL`/`PROGRAM_CONFLICT` fire; ARC/PLC stacking and `fsaEligibility` are enforced; cost-share halving and provisional zero rates are disclosed (CE-3/5/10/13/14 FIXED). Recoverable program codes map to agent-visible `rejected` (CE-7). `close_program_documents` is registered (probe).

**Still-open.** `fsaPlantedAcresForCrop` still falls back to `base_acres` (`src/farmbench/engine/programs.ts:773,799`) and `postFsaArcPlc` accepts it for the day-215 spot check (`:1028-1046`) — NEW-15. Named deadlines still lack FSA payment/CRP/ecosystem/transition terms (CE-9).

**Fix.** Require standing/field-history evidence for the spot check; project the missing deadlines.
