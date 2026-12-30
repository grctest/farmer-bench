# Stage 12 — Economics, profit, invariants and repeatability

**Verdict: Not verifiable economically; technical support is partially functional (source-only).**

No fixed-seed 365-day run was executed, so no profitability, second-season persistence or terminal-state claim is `runtime-probed`. What is source-verified: wages, onboarding, overtime, payroll penalties, workers' comp, treatment/care costs, disposal compounding, diagnostics and the worker seam all persist across ticks and the year boundary through documented invariants; a second season reads the same persisted seam. The economics are undermined by STK-01 (Night rounds are free) and STK-05 (two divergent drench price effects); neither generic reference profitability nor one seed would establish stockperson profitability.

## Evidence matrix

| Requirement | Symbol / path | Status | Evidence |
|---|---|---|---|
| Wage band from role | `ROLE_WAGE_BAND` (`labour-management.ts:134`) + `src/farmbench/catalog/data/labour/labour.json` (`livestock` 1,600–2,800 c/h) | stockperson is paid from `livestock` band; no stockperson band | source-verified |
| Onboarding | `ONBOARDING_RAMP_DAYS = 14` (`labour-ramp.ts:6`), 1.25× hours while ramping, peak seasons add 2 days | implemented | source-verified |
| Overtime | `OWNER_OPERATOR_BANDS.overtimeMultiplier = 1.5` (`catalog labour.json`) applied in `updateWorkerDay` | implemented when hours > shift | source-verified |
| Payroll late penalty | `payrollPenaltyCents` (`labour-management.ts:785`) compounding 2%/day | quoted Night, assessed `finance/payroll-night.ts` | source-verified |
| Workers' comp | `workersCompPremiumCents` 6% (`labour-management.ts:801`); claim pricing at Night; deductible 5,000c | implemented | source-verified |
| Care/treatment costs | `CARE_TASK_SPECS` (`care.ts:50`): vaccinate 5,000c, deworm 1,500c, foot_trim 3,000c, vet 15,000c, dispose 2,500c | manual path charges; **Night round skips** (STK-01) | source-verified |
| Herd health diagnostics | `runHealthDiagnostic` charges `HEALTH_TASKS` (fec 1,200c, vaccinate 2,500c, scc 800c, lameness 900c, preg 1,800c) to `veterinary`/`cash` | implemented | source-verified |
| Deadstock compounding | `disposalCompoundCharge` 1,500c × 1.5^late, cap 30,000c; once-keyed per death | implemented Night | source-verified |
| Ledger once-only | `postOnceKeyedLedgerEntry` / once-key per herdwork session, disposal, overtime | implemented | source-verified |
| Payroll idempotency | `pay_payroll` draws down `payAccruedCents`; single Night settlement | implemented | source-verified |
| Diagnostic persistence | `recordHerdDiagnostic` / `recordStateDiagnostics` (cap 12), `conditionScoreHistory` (14), health programme tasks (cap 12) | bounded and persisted; validated by livestock invariants | source-verified |
| Standing duties / seam invariants | `assertStandingDutiesState` (`invariants-extra.ts:2045`) in `assertStateInvariants` (`invariants.ts:256`) | implemented; called per tick from `tick.ts:122` | source-verified |
| NAV / scoring | `scoreFarmRun` (`scoring.ts:1408`) uses `livestockNavValueCents` | health affects NAV; live | source-verified |
| Repeatability | specialty on `workerSeams`, diagnostics on `herd.care`, health programme on `herd.healthProgramme` all survive the tick | by construction; not probed | source-verified |
| Guard paths | typed rejections; no throw found | source-verified | source-verified |
| Terminal-state 365-day run | — | **not re-probed** | not verified |

## Source-derived arithmetic (illustrative, not a profitability claim)

- A `livestock`-role stockperson at the band floor (1,600 c/h) on an 8 h shift costs 12,800 c/day gross; at the band ceiling (2,800 c/h) 22,400 c/day.
- One manual `deworm` duty: 0.5 h wage (800 c at floor) + 1,500 c supply = 2,300 c. On the Night standing-duty path STK-01 charges neither, so a daily `deworm` roster would avoid 547,500 c/year of supply alone and 292,000 c/year of wages are still paid by `dutyHoursForWorkerOnDay` (0.5 h × 1,600 c) — the supply leg is the uncharged amount.
- One manual `vet` duty: 2 h wage (3,200 c at floor) + 15,000 c = 18,200 c; Night path charges 3,200 c wage only → 15,000 c uncharged per interval.
- A 30-day daily `vaccinate` roster at 5,000 c supply: 150,000 c uncharged per year (plus the health-gain asset uplift).
- Payroll one week late on 89,600 c (7 × 12,800 c): `(1.02^7 − 1) × 89,600 ≈ 12,200 c` penalty; workers' comp premium 6% ≈ 5,376 c.

**Technical support vs economic viability:** technical support is partially functional (stages 1–11); economic viability is **not established** and is currently distorted by the STK-01 free-care hole and the STK-05 drench divergence. No claim about stockperson profitability is made from the scripted reference or a single seed.

## Invariants and durability notes

- `assertStateInvariants` runs every tick (`tick.ts:122`); standing-duty, worker-seam, livestock-health-programme and condition-history caps are in `invariants-extra.ts`/`invariants-livestock.ts` and are reached by the handlers.
- The persist/reload round-trip for standing duties is checked by `assertStandingReloadRoundTrip` (`invariants.ts:199`).
- `conditionScoreHistory` and diagnostics are bounded so a long season cannot exceed the invariants (`livestock-cohorts.ts#GENETICS_LEDGER_CAP`, `MAX_HERD_DIAGNOSTICS`).
- Year boundary: `attemptCertification` retry day uses absolute-day arithmetic; health programme `nextDue` uses absolute days; both avoid year-end wrap bugs.