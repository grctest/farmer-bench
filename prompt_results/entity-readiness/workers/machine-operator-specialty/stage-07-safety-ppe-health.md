# Stage 7 — Safety, PPE and health

**Question:** Do `PPE_PROFILES` define required machinery PPE and does the work order check/consume it, do `LABOUR_FILING_IDS` cover operator filings, does `heatInjuryFactor` raise risk in hot conditions, and are missing PPE / expired filing / heat injury material and observable with health persisting across Night?

## Evidence matrix

| Check | Evidence (file / symbol) | Class |
|---|---|---|
| PPE profiles published | `labour-compliance.ts#PPE_PROFILES` (133–165): respirator, gloves, goggles, hearing, applicator_respirator, cut_gloves, fall_harness with cost + hazardFactor | source-verified |
| PPE changes a machine outcome | `#ppeHazardFactor` (185) consumed at `machinery-system.ts:425/426` (breakdown/header hazard) and `registry-work-order-activation.ts:496` | source-verified |
| PPE is a work-order gate | Only `sprayPPEStocked`/`flowerCutPPEStocked` (`labour-compliance.ts:214/223`) gate a work order; no `machinePPEStocked` gate or per-order PPE consumption for machine ops | source-verified (MO-11) |
| Filings live | `LABOUR_FILING_IDS` (20) + `LABOUR_FILING_REQUIREMENTS` (52); callers in `finance/payroll-night.ts`, `observe-alerts.ts:894`, `tools/registry/compliance.ts:935` | source-verified |
| Operator-specific filing | IDs are minimum_wage_report, guest_worker_plan, pesticide_applicator_filing — no machine-operator/CDL filing; CDL is a paid exam gate for haul (`CERT_EXAM_IDS` includes `cdl`) | source-verified |
| Heat injury | `safety-system.ts#heatInjuryFactor` (73), `HEAT_STRESS_TEMP_C` 32; consumed at `labor-system.ts:824–836` and `registry/observe.ts:1475` | source-verified |
| Health persists across Night | `WorkerState.injury`/`illness` written by `labor-system.ts#createLaborSystem` and read by `workerAvailable`; `rollWorkerIllness` recovers at Night | source-verified |

## Complete trace

- **Public tool/action + schema:** `buy_ppe`/compliance tools, `file_*_filing`, `manage_workforce(action=certify)`, `get_safety_status`, work-order verbs.
- **Registration / availability:** compliance tool group registers filings/PPE reads; `manage_workforce(certify)` charges seeded exam; work-order creation M/A/E.
- **Handler:** `labour-compliance.ts#ppeHazardFactor`, `#sprayPPEStocked`; `safety-system.ts#workerStrainExposure`; labor Night roll.
- **Engine mutation:** PPE stock in `extendedSystems.labourCompliance.ppe`; filings in the same seam; `worker.injury/illness`.
- **Scheduler/Night caller:** `advanceLabourComplianceNight` in `runNightDomainPasses`; injury roll in `createLaborSystem`.
- **Persisted state/invariants:** `assertLabourComplianceState` in `state/invariants-extra.ts` validates ppeId against `PPE_PROFILES` (line 431); worker health in `WorkerState`.
- **Observation/alert:** `get_safety_status` publishes `heatFactor`, `ppe` status; `WORKER_INJURY`/`WORKER_ILLNESS` notices; `ppeStatus`.
- **Ledger/NAV:** filing penalties posted at Night; injury comp claims posted to insurance/cash; PPE purchases debit the appropriate expense.
- **Exact source symbols:** `PPE_PROFILES`, `LABOUR_FILING_IDS`, `ppeHazardFactor`, `sprayPPEStocked`, `heatInjuryFactor`, `workerStrainExposure`, `advanceLabourComplianceNight`, `rollWorkerIllness`.

## Assessment

**Partial.** Filings, heat injury and PPE are live with real callers and worker health persists across Night. For machinery work specifically, PPE is a global stock-based hazard discount rather than a per-order check or consumption (MO-11), and `LABOUR_FILING_IDS` contains no operator-specific filing (the CDL requirement is a certification gate instead).
