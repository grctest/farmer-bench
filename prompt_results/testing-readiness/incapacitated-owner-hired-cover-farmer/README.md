# Incapacitated owner with hired cover — testing readiness (re-run)

**Re-run date:** 2026-11-28. **Seed convention:** `--seed 1`. No live model provider invoked. Owner treated purely as a labor-capability resource.

**Evidence legend:** `S` = source-verified; `R` = runtime-probed (Node 26 TS stripping); `A` = committed-artifact. Current line numbers used.

**Docs read (non-test):** `lat.md/community-welfare.md`, `machinery-labor.md`, `scheduler.md`, `tools.md`, `tool-catalog.md`; root `README.md`. `lat check` passes via node (`R`); no `bun` on PATH.

## Verdict summary

| Stage | Result | Evidence |
| --- | --- | --- |
| Exposure → injury | HELD | `owner-exposure.ts`, `wellbeing-system.ts` `S`,`R` |
| Owner-only tool blocking | HELD (stale citation) | `dispatcher.ts:1089-1123`; `owner-exposure.ts:137,166` `S`,`R` |
| Observation / alternatives | HELD | `observe.ts:2714-2751`, `wellbeing-system.ts:495-520` `S`,`R` |
| Cover path + urgency premium | HELD | `registry/labor.ts:95,559-569`; `registry/delegation.ts` `S` |
| Task continuity | HELD | `delegation.ts#advanceDelegationNight`, `workforce.ts` `S` |
| Recovery | HELD | `wellbeing-system.ts:495-520`, `labor-system.ts:479-488` `S` |

**Top finding:** `OWNER_CAPABILITY_TOOLS` is cited under `runner/dispatcher.ts` but defined in `engine/owner-exposure.ts:137`; the dispatcher consumes it through `requiredOwnerCapability` (`:166`). The prior "expectedRecoveryDay derived from a constant" finding is **partially fixed** (observation now uses the live value). Per-stage evidence in `01-…06-…`; ranked fixes in `findings-and-fixes.md`.
