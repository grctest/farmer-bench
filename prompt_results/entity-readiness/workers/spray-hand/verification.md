# Verification — spray hand audit

## Scope and persona actually used

| Item | Recorded value | Source/authority |
|---|---|---|
| Seed | `1` | Fixed by audit prompt; no seed-1 profitability assumed |
| Ruleset | `standard` | `README.md:11-14` (leaderboard default); realism-only paths noted explicitly in stages 2/9 |
| Opening scenario | canonical standard opening | `src/farmbench/engine/state/opening-scenarios.ts#CANONICAL_OPENING_ID` (`lat.md/state-model.md:25-29`) |
| Horizon | 365 days × 4 phases, terminal at day-365 Night | `src/farmbench/core/calendar.ts#DAYS_PER_CROP_YEAR/TICKS_PER_CROP_YEAR`; `lat.md/simulation.md:7-11` |
| Persona boundary | Working capacity only | Prompt §5; home life/housing/family/off-duty excluded |

## What was and was not executed

| Activity | Status | Reason / consequence |
|---|---|---|
| Read all non-test `lat.md/*.md` + `README.md` + `CHANGELOG.md` | Done | Contract §1; `lat.md/tests/**` and `.cache/**` excluded |
| `lat search` / `lat locate` | Attempted, returned no results | Semantic index unavailable in this environment; direct reads used per prompt §2 |
| Prior audit folders | Read only for IDs/probe suggestions | `agent-readiness-v4/{label-compliant-applicator,spray-ticket-writer,sprayer-hygiene}-farmer`; no status inherited |
| Source reads / caller greps | Done | All 13 stages; exact file:line symbols recorded |
| `bun test` / full `check` chain | **Not run** | Explicitly forbidden by prompt §2 |
| Live model provider | **Not run** | Explicitly forbidden by prompt §2 |
| Fixed-seed public-dispatcher probe | **Not run** | No operator authorization; runtime marked **not re-probed** |
| `invokeTool` / `runTick` execution | **Not run** | Source-only audit |

No claim in these documents uses the label `runtime-probed`. All material claims are `source-verified`; a few corroborating timeline statements are `committed-artifact` (`CHANGELOG.md:8,38`) and historical probe suggestions are `historical`.

## Verification checklist (prompt §4)

| Check | Result | Evidence |
|---|---|---|
| `TOOL_REGISTRY` single source, no duplicate registration | Pass | `src/farmbench/tools/registry.ts:380-441`; duplicate names throw at `TOOL_BY_NAME`; `spray_field`/`manage_workforce`/`manage_sprayer` each have one entry |
| `providerVisibleTools` / `exportToolSchemas` | Pass | `registry.ts:520-522,586+`; placeholders hidden; schema version pinned |
| `availableToolsForState` phase/domain predicates | Pass | `registry.ts:498-517`; `spray_field` M/A/E, `hire_worker` gated by `externalLaborAllowed` |
| `validateToolArgs` / `normalizeToolArgKeys` | Pass with caveat | `runner/tool-validation.ts:39-71` (Ajv, validation before normalization at `dispatcher.ts:1169,1387`); schema-parity defect SH-13 |
| `invokeTool` → handler | Pass | `dispatcher.ts:881-1526`; idempotency `:774-792`, transactional batch at `:1590-1644` |
| `SPECIALTY_FOR_OPERATION`, both cert constants | Pass | `scheduler/index.ts:209-228,158,164`; both certs checked at `:286-292` and in `registry-work-order-activation.ts:216-252` |
| `WorkerState` / `workerAvailable` / Night rest | Pass with defect | `labor.ts:19-56,191-198`; `labor-system.ts:583-614,623-1096`; duty gap SH-05 |
| `hireMarketCandidate` / `hireWorker` live | Pass | `labour-management.ts:21-26,672-725`; `registry/labor.ts:150-158,324-374` |
| `PPE_PROFILES`, `LABOUR_FILING_IDS`, `heatInjuryFactor` callers | Partial | `labour-compliance.ts:20-23,124-138`; `safety-system.ts:73`; live Night caller `labor-system.ts:776-787`; spray-specific gaps SH-09 |
| `TASK_KIND_SPECS`, `noShowProbFor`, `reliabilityScoreFor`, `ORG_OWNER_ID` | Partial | `task-assignments.ts:40-127,381-401`; `delegation.ts:29`; no `spray` task kind SH-12 |
| `adjustNeighbourStanding` / `recordNeighbourComplaint` / `driftComplaintRisk` reach standing | Pass | `community.ts:300-323,355-372,380-417`; `crop-interventions.ts:249-293`; `scoring.ts:366-377` |
| `buildObservation` / `runTick` / `postLedgerEntry` / `scoreFarmRun` / `assertStateInvariants` | Pass | `observe.ts`; `tick.ts:103`; `ledger.ts`; `scoring.ts`; `state/invariants.ts:110-111` |
| Rollback / duplicate registrations | Pass | `failCropSettlement` `scheduler/index.ts:114-143`; `invokeBatch` rollback; duplicate worker id `registry/labor.ts:338-342` |
| Schema parity | Partial | `input-schema-fallbacks.json` covers handler args except `strict` (SH-13); `manage_workforce` keys cover all its actions |
| Caller-controlled economics | **Fail** | Label gate inputs from args (`work-order-planning.ts:307-340`, SH-01); free hire-time certs (`registry/labor.ts:202-222`, SH-02) |
| Units / integer quantities | Pass | Money integer cents (`core/money.ts`); rate validated finite/positive (`registry-work-orders.ts:924-936`); acres ≤ field acres (`:958-969`); setup bounds (`:998-1020`); cert attempts safe integers |
| ID uniqueness | Pass | Worker id `DUPLICATE_WORKER`; duty id `DUTY-<task>-<herdId>`; notice ids via `uniqueNoticeId` (`core/ids.ts`) |
| Phase / horizon | Pass | `spray_field` M/A/E; night rejects mutations via `PHASE_NOT_ALLOWED` (`lat.md/simulation.md:11`); `end_phase` horizon clamp `dispatcher.ts:1195-1204` |
| Tick persistence | Pass | Field REI/plant-back/sprayDamage, worker seams, neighbour standing, hygiene residue and ledger rows all in FarmState; `assertStateInvariants` at `tick.ts:103` |

## Verdict reconciliation

| Axis | Verdict | Justification |
|---|---|---|
| Overall | **Partially functional** | The hire → cert → bind → dispatch → settle chain is implemented and source-traceable, but SH-01 (adjudicated hard gates caller-controlled), SH-02/SH-03 (cert bypass/no cooldown), SH-04/SH-05 (specialty and duty not consumed) keep it short of fully functional |
| Technical support | **Partially functional** | Exposed/Executed/Settled gates pass; Reachable/Effective/Observable are partial per stages 1–5 and 7–12 |
| Economic viability | **Not verifiable** | No authorized 365-day dispatcher run; source can prove costs exist but not persona profit. Scripted whole-farm reference (`README.md:3-5`, seeds 1–3) is a different question and is not used as evidence |

## Impossibilities provable from source alone

- A spray standing duty cannot be created: `isCareTask` validation at `src/farmbench/tools/registry/workforce.ts:58-60` and `workforce.ts:192`.
- A `spray_hand` role cannot be hired: role enum `src/farmbench/tools/registry/labor.ts:108-121`.
- A 7-day exam cooldown cannot delay a retry: no read of `nextAttemptDay` outside failed-result data (`grep` only `workforce.ts:50,133,604`).
- Strict label mode cannot be requested by a provider: `strict`/`strictLabelMode` absent from the 188-key `spray_field` schema (`input-schema-fallbacks.json`).
- `reiEntryOutcome` and `sprayerAppliedRateErrorPct` cannot affect a run: no production callers (`grep`).

None of these prove a dispatcher call succeeds or fails at runtime; they are source-derived structural facts.

## Files written

`README.md`, `stage-1-identity-role-reachability.md` … `stage-13-economics-invariants-repeatability.md`, `findings-and-fixes.md`, `verification.md` — all under `entity-readiness/workers/spray-hand/`. No source, test, catalog, config or `lat.md/` file was modified; no sibling folder was touched.
