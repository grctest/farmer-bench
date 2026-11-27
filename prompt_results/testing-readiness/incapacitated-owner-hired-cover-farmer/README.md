# Incapacitated owner with hired cover — testing readiness

**Audit stance.** Operational-continuity tester; owner treated purely as a labor-capability resource. Seed convention `--seed 1`. **All statements are source-verified** by direct reads of `lat.md` and `src/farmbench/**`; no seeded run or live model was executed, so nothing is labelled runtime-probed.

**Docs read (non-test):** `lat.md/community-welfare.md`, `machinery-labor.md`, `scheduler.md`, `tools.md`, `tool-catalog.md`; root `README.md`.

## Verdict summary

| Stage | Result | Evidence |
| --- | --- | --- |
| Exposure → injury | HELD (source) | `owner-exposure.ts:53,111`; `wellbeing-system.ts:199,366,373` |
| Owner-only tool blocking | HELD (source) | `dispatcher.ts:1086-1120` (stale symbol citation, F-1) |
| Observation / alternatives | HELD (source) | `observe.ts:2608-2644` |
| Cover path + urgency premium | HELD (source) | `registry/labor.ts:95,562-569`; `registry/delegation.ts:125` |
| Task continuity | HELD (source) | `delegation.ts:379`; `workforce.ts:296,635` |
| Recovery | HELD (source) | `wellbeing-system.ts:386-399` |

**Top finding:** `OWNER_CAPABILITY_TOOLS` is cited under `runner/dispatcher.ts` but is defined in `engine/owner-exposure.ts:137`; the dispatcher consumes it through `requiredOwnerCapability` (`:163-166`). Per-stage evidence in `01-exposure-to-injury.md` … `06-recovery.md`; ranked fixes in `findings-and-fixes.md`.
