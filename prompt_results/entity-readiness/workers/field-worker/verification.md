# Verification — Field worker (source-only)

## Method
Adopted the persona of a 365-day agent hiring `field` workers. Read all cited `lat.md/` design docs (non-test) plus `README.md`/`CHANGELOG.md`, then re-derived reality directly from `src/farmbench/**` via direct reads. No `bun test`, no full check chain, no live model provider, and no public-dispatcher probe were run. **No seed, ruleset, opening scenario or horizon was used** because no runtime evidence was used.

## Evidence classes used
- **source-verified** — every material claim in the stage documents, traced to `file:line` symbols.
- **committed-artifact** — NAV/`scoreFarmRun` role note (design docs), dated 2025-11, not proof of today's runtime.
- **historical** — the prior field-worker audit (2025-11-25), used only to identify stale findings.
- **runtime-probed** — none. All dispatcher-success statements are explicitly **not re-probed**.

## What was verified
- Role string/wage band: `field` accepted; 1500–2600¢/hr from `labour.json`; per-role validation in `labor.ts:429-466` (`ROLE_WAGE_BAND` at `labour-management.ts:139`).
- Fatigue `5×max(0,h−8)` (`labor.ts:104-109`), night recovery constant 12 (`labor.ts:141`) with its conditional application (`labor-system.ts:1017-1025`).
- `ONBOARDING_RAMP_DAYS=14`, `FIELD_WORK_MIN_SKILL=0.5`, `ONBOARDING_HOURS_MULTIPLIER=1.25` (`labour-ramp.ts`); capacity consumes reciprocal (`scheduler/capacity.ts:194-207`).
- Vague-instruction multiplier 1.5 (`task-assignments.ts:190,918`) — separate from ramp.
- `TASK_KIND_SPECS`, `noShowProbFor`, `reliabilityScoreFor`, `cdlGateForHaul`, `FOREMAN_TASK_ALLOWLIST`, `delegateWorkOrder`, `verifyTask`, `ORG_OWNER_ID` all present and live.
- `settleWorkerPay`, `payrollPenaltyCents`, `workersCompPremiumCents`, `moraleBand`, `resignationRisk`, `workerPerformanceTier`, `coachWorker`, `warnWorker`, `setAutonomyPolicy` all present.
- `soil_test` latency: `createSoilTestRecord`/`availableAt`/`soilTestResultAvailable` real (`soil-test.ts`), read-gated in observe/w3 tools.
- `buildObservation`, `runTick`, `postLedgerEntry`, `scoreFarmRun`, `assertStateInvariants` all present.

## Stale / absent symbols
- `src/farmbench/engine/labor-management.ts` (American spelling) does not exist; live hiring authority is `labour-management.ts` plus tool handlers. Old citations are documentation drift.
- Prior FW-01 (union-of-bands wage bug) is stale against current source.

## Overall verdict
**Partially functional** (technical support partial in source; economic viability not runtime-probed). Separate economic result: **not established** by a source-only audit.
