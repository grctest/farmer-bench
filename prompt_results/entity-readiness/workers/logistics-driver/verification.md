# Verification — `logistics` role (re-run)

## Basis

- Seed label `farmbench-audit-logistics-01` is **historical** only (carried from the prior pack); it was not executed. Ruleset `standard`; opening scenario "default home-place farm"; horizon 365 days / 4 phases / 1,460 ticks.
- Method: source-first. Design docs read first (`lat.md/machinery-labor.md`, `crop-operations.md`, `marketing-channels.md`, `events-markets.md`, `land-water.md`, `spatial-realism.md`, `compliance-trade.md`, `finance.md`, `finance-night.md`, `core-primitives.md`, `state-model.md`, `invariants.md`, `tool-catalog.md`, `tool-domains.md`, `tool-plumbing.md`, `tools.md`, `catalog-domains.md`, `glossary.md`, root `README.md`, `CHANGELOG.md`), then current code. Prior report in the target folder and `core_plans/_work/digests/C16-workers.md` were treated as historical leads only.

## Not run (operator-forbidden)

- No `bun test`, no full check chain, no CI gate, no live model/LLM API.
- **No fixed-seed dispatcher probe** — runtime behavior was not re-probed. No committed artifact is treated as proof of today's runtime behavior. All findings are **source-verified** static findings; none is **runtime-probed**. No runtime success is claimed.

## Symbols resolved against the current tree

All prompt-cited symbols were located: `WorkerState`, `workerAvailable`, `updateWorkerDay`, `settleWorkerPay`, `createLaborSystem`, `runNightDomainPasses`, `rollInjury` (private, live at `labor-system.ts:828`), `operatorQualifiedForOperation`, `capacityResourcesForState`, `workerSkillFactor`, `CERT_EXAM_IDS`, `attemptCertification`, `hireWorker`, `hireMarketCandidate`, `trainWorker`, `cdlGateForHaul`, `FARM_CDL_EXEMPT_MILES`, `TASK_KIND_SPECS`, `noShowProbFor`, `delegateWorkOrder`, `verifyTask`, `FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE`, `MAX_SPEND_AUTHORITY_CENTS`, `moraleBand`, `resignationRisk`, `workerPerformanceTier`, `coachWorker`, `warnWorker`, `setAutonomyPolicy`, `payrollPenaltyCents`, `workersCompPremiumCents`, `laborToolEntries`, `laborPayrollToolEntries`, `laborPerformanceToolEntries`, `workforceToolEntries`, `runTick`, `buildObservation`, `postLedgerEntry`, `scoreFarmRun`, `assertStateInvariants`.

## Key source checks

- Logistics band `1700–3000` confirmed in `catalog/data/labour/labour.json:19-23`; other bands distinct; `WAGE_OUT_OF_BAND` at hire (`labor.ts:480-486`); bypass after hire via `raise_pay` (LOG-09).
- `cdlGateForHaul` + 150 mi exemption confirmed, but all destinations ≤42 km → CDL unreachable (LOG-02); certifications cannot be forged at hire.
- Payload 25 t, GVW 80,000 lb, frost axle 15,000 lb in months 2-4 confirmed live in `haulLoadGate`/`haulComplianceVerdict`/activation; all use `DEFAULT_BUSHEL_WEIGHT_LB = 56` despite `BUSHEL_WEIGHT_POUNDS` existing (LOG-01, LOG-05).
- Real haul gate is `machine_operator`/0.6, not the advertised 0.5 (LOG-04); activation specialty rejection enabling tool (LOG-06).
- Queue hours priced as idle fee at sale but not driver time (LOG-03); late delivery only via manager review (LOG-07).
- Per-diem: zero `perDiem`/`per_diem`/`per-diem` matches in `src/` (source-verified absence).
- No-show/injury/quit pause work orders with reassign/resume path (`scheduler/index.ts:896-962`) — that advertised recovery is present, so no new finding was raised there.
- Wages settle once (`settleWorkerPay`, `pay_payroll`), freight/idempotent received lot, ledger cash invariant, `scoreFarmRun`/`assertStateInvariants` — settled/durable mechanisms present.
- Hired logistics driving confirmed distinct from CONTRACTOR `recorded_only` haul bookings (`workforce.ts:1319-1342`, `coop-system.ts:977-996`).

## Evidence-class ledger

| Claim | Class |
|---|---|
| All static symbol/constant/gate findings LOG-01..LOG-09 | source-verified |
| Prior-folder LOG-A1/A2 and `core_plans` digest severities | historical |
| Committed artifacts (api-manifest, tool schemas) | committed-artifact (not proof of runtime) |
| Any 365-day run outcome, second-season economics, profitability | not verified / not verifiable |

## Findings carried forward

LOG-01 (High), LOG-02 (High), LOG-04 (High), LOG-03 (Medium), LOG-05/06/07/08/09 (Low). Upgrades from the historical Medium rating (LOG-01/02/04) are justified by the prompt's High rubric: major compliance gap, advertised capability dead, and materially misleading gate respectively. No Critical finding.
