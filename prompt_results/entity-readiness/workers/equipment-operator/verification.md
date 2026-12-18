# Verification — equipment operator

## Method and scope

- **Mode:** source-first audit. Design intent was read from `lat.md/*.md` (non-test, non-cache) plus root docs, then reality was re-derived from current TypeScript/JSON source. Prior report in the target folder was treated as historical lead only.
- **Audit label / seed:** `farmbench-audit-operator-02` (continuity label; no runtime seed was used). Prior committed artifact used `farmbench-audit-operator-01` — historical only.
- **Ruleset / opening / horizon:** `standard`, canonical standard opening (home place, no hands), 365 days / 1,460 ticks / four phases. Static constants are seed-independent; no run evidence was produced.
- **Not run (explicitly forbidden):** `bun test`, the full check chain, CI, live model/provider, and the optional fixed-seed public-dispatcher probe. **Runtime behavior was not re-probed** — no claim of runtime success is made anywhere in this report.

## Evidence classes used

- **source-verified** — current file/symbol read (`engine/labor.ts`, `labor-system.ts`, `labour-management.ts`, `workforce.ts`, `scheduler/index.ts`, `scheduler/capacity.ts`, `scheduler/machine-capability.ts`, `task-assignments.ts`, `crew-morale.ts`, `worker-performance.ts`, `delegation.ts`, `machinery.ts`, `ledger.ts`, `scoring.ts`, `state/invariants*.ts`, `observe*.ts`, tool registries `labor*`/`workforce`/`delegation`, `catalog/data/labour/labour.json`, `catalog/labour.ts`, `registry.ts`, `input-schema-fallbacks.json`).
- **committed-artifact** — `lat.md` design docs and published catalog JSON; used for intent and published constants only.
- **historical** — prior report IDs (OPE-A1..A4, OPE-01..06) used as leads, never as current-status proof.
- **runtime-probed** — none.

## What was re-verified in source

1. `operator` is the default hire role; valid role set; wage band `machinery` 1800–3200¢/hr mapped via `ROLE_WAGE_BAND`; skill [0.3,2] default 1; wage safe-integer in band; shift (0,12] default 8; reliability [0.6,0.98]; no-show [0,0.4]; morale 75 / fatigue 0; certs not declarable; `WorkerState` appended via `hireWorker`; `workerAvailable` sees it immediately through `state.labour.workers`.
2. Spray gate needs both `sprayer_applicator` + `wps_handler`; haul needs skill ≥0.5 and CDL/150-mile exemption (hire-time override ignored); `machine_operator` specialty floor 0.6 consumed by `SPECIALTY_FOR_OPERATION` and `operatorQualifiedForOperation`; `OPERATOR_EXHAUSTED` at fatigue ≥90; daily 1.5× shift cap with 1.5× overtime capped at Night.
3. `attemptCertification` charges 6,000¢, seeded pass 0.7×skill-floor, grants real certs and raises skill, with retry cooldown; `trainWorker` raises skill only; `workerSkillFactor` prices skill/performance/fatigue.
4. `rollInjury` / `rollWorkerIllness` remove availability; PPE hazard factor feeds injury; no-show pauses work-order dispatch with a reassignment notice; `resignationRisk = fatigue/100 + 0.25 if pay late`; `moraleBand` steps 70/45/20.
5. `settleWorkerPay` withholds on failed critical review; `pay_payroll` debits cash once and is a no-op with no payable; `payrollPenaltyCents` compounds; `workersCompPremiumCents`/claim/deductible post through the ledger; `computeNav` includes unpaid wages; `assertStateInvariants` guards worker ids, bindings and ledger parity.
6. Cold start (`COLD_START_UPSET_PCT=0.25`, `COLD_WEAR_MULTIPLIER=4`) and trafficability are shared pre-bind gates in `machineCapabilityVerdict`; overdue calibration affects plant stand and harvest loss.
7. `TOOL_REGISTRY` assembles all labor groups once; `TOOL_BY_NAME` rejects duplicates; `providerVisibleTools` / `PLACEHOLDER_TOOL_NAMES` hide placeholders; observation readiness discloses role, skill, certs, specialty, fatigue, hours, wage, no-show and `qualifiedOperations`.

## Prior-caveat re-check (matching audit OPE-01..OPE-06)

| Prior ID | Topic | Current status |
|---|---|---|
| OPE-01 | schedule patch semantics | Re-checked; no current open defect found from source (`resumeWorkOrder` rebinds + tool revalidates). Historical label retained in findings. |
| OPE-02 | stale wage range | Resolved — prompt corrected; source band 1800–3200 read from catalog. Not re-reported. |
| OPE-03 | surged hiring cost hidden | Still partially open — hire result discloses it, `get_hire_market` does not → OPE-F3 (Medium). |
| OPE-04 | private `rollInjury` | Still open — no injury-risk readout → OPE-F4 (Medium). |
| OPE-05 | citation drift | Still open — `runNightDomainPasses` cited but private → OPE-F7 (Low). |
| OPE-06 | shift-vs-work cap | Helper drift only; all live callers pair cap checks and Night caps pay → OPE-F6 (Low). |

## Defects found (summary)

- High: OPE-F1 (spray cert vs explicit specialty gate inconsistency), OPE-F2 (hire+specialty rejection commits cash/worker).
- Medium: OPE-F3 (hidden hire-cost surge), OPE-F4 (no injury-risk readout).
- Low: OPE-F5 (`machinery`/`operator` naming drift), OPE-F6 (`workerAvailable` helper drift), OPE-F7 (citation drift).

## Limitations

- Source-derived arithmetic can prove a gate or price is present/bounded, but cannot prove a dispatcher path succeeds. No committed artifact or doc statement was accepted as proof of current runtime behavior.
- Stage 7 technical support and economics are **Not verifiable** without a fixed-seed run; none was performed.
- No source, test, catalog, config or `lat.md` file was modified by this audit; only the ten report markdown files in this folder were written.
