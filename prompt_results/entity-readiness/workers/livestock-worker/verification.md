# Livestock worker — verification record (re-run 2026-11-28)

## Method

Source-first audit of current `src/` at `HEAD = b170effb`: registry entries → `providerVisibleTools`/`exportToolSchemas` → `availableToolsForState` → `validateToolArgs`/`normalizeToolArgKeys` → `invokeTool` → handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants. Every named helper was searched for a live caller. Design intent was read from non-test `lat.md/`, `README.md`, `CHANGELOG.md`; `plans/`/`deferred/` were not used for current status. `lat search` was unavailable (no LLM key); direct reads and `lat locate`-style lookup were used.

## Evidence classes

- `source-verified` — claim traced to a current `file:symbol/line` in `src/`.
- `committed-artifact` — dated published artifact or ledger note; not proof of today's runtime behavior.
- `runtime-probed` — none; no fixed-seed public-dispatcher probe was authorized.
- `historical` — prior-audit claim retained only to mark it stale/resolved.

## Probe configuration

Seed / ruleset / opening scenario / horizon: **not applicable** (no runtime evidence used). No `bun test`, full check chain, or live model provider was run.

## Verified symbol coverage

All section-4 symbols were located in current source and cited in stage matrices: `WorkerState`, `workerAvailable`, `updateWorkerDay`, `settleWorkerPay`, `createLaborSystem`, `runNightDomainPasses` (module-private), `rollInjury` (private), `WORKER_SPECIALTIES` (milker/stockperson minSkill 0.5), `setStandingDuty`, `SPECIALTY_FOR_CARE_TASK`, `SKILL_REQUIRED_FOR_CARE_TASK`, `CARE_TASKS`, `care.ts` bedding helpers, `noShowProbFor`, `TASK_KIND_SPECS`, `capacityResourcesForState`, `delegateWorkOrder`, `verifyTask`, `moraleBand`, `resignationRisk`, `workerPerformanceTier`, `coachWorker`, `warnWorker`, `setAutonomyPolicy`, `payrollPenaltyCents`, `workersCompPremiumCents`, all five tool registries, `runTick`, `buildObservation`, `postLedgerEntry`, `scoreFarmRun`, `assertStateInvariants`.

## Recently resolved / now-fixed (still fixed)

- Stale-bedding welfare backed by `care.ts` state writes, not just a notice.
- `SPECIALTY_FOR_CARE_TASK` gates health-sensitive care to stockperson.
- Night recovery no longer blocked by ordinary day hours (still conditional on overtime/injury/night-work).
- `labor-management.ts` (American spelling) absent; British `labour-management.ts` is the single live hiring authority (documentation drift retained).

## Verdict basis

Technical support: **Partially functional** — role/band/specialties/standing duties/bedding welfare live; seam-vs-state wording, conditional recovery and two-phase settlement remain. Economic result: **Not established** — source-only; no fixed-seed 365-day dispatcher run. A source-only audit establishes defects and doc drift but cannot claim dispatcher success.
