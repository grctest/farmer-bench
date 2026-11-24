# Stage 2 — Skill gating (v4, seed 1)

**Still-open (F2).** `src/farmbench/tools/livestock/registry-livestock-husbandry.ts:1326` still reads `const skill = numberArg(input, 'skill', worker?.skill ?? 1)`. The caller can assert `skill`, and absence of an operator defaults to 1 — above every published floor. `src/farmbench/engine/routine-husbandry.ts:141-143` compares the number correctly but cannot know it is untrusted. A no-operator `dehorn` still clears the 0.6 floor for free.

**Still-open (F6).** `src/farmbench/engine/workforce.ts#WORKER_SPECIALTIES` (with `stockperson`), `#setWorkerSpecialty`, and `#attemptCertification` still exist, but `routineProcedureHusbandry` consults only `worker.skill`/`operatorId` (`registry-livestock-husbandry.ts:1326`); no specialty or safety-certificate gate was added.

**Still-open (F8).** The provider fallback schema for `manage_livestock` still omits `skill` while `ALL_TOOL_ARG_KEYS` includes it, so native callers do not see the caller-trusted override.

**Agent impact.** A "skilled technician" has no edge to earn — the gate is self-attested. Source-verified, runtime not re-probed; no post-v3 fix landed.
