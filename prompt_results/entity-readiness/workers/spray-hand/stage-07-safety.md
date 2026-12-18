# Spray-hand stage 7 — Safety, PPE and health

**Result: Pass.** Evidence: source-verified.

## Evidence matrix

| Requirement | Source | Class |
|---|---|---|
| `PPE_PROFILES` define protective equipment incl. applicator respirator | `labour-compliance.ts#PPE_PROFILES` :133–165, `applicator_respirator` hazardFactor 0.35 | source-verified |
| Work order checks/consumes PPE | `registry-work-order-activation.ts:516–532` (`sprayPPEStocked`, `PPE_REQUIRED`, `enablingTool: buy_ppe`, caller `ppe` echoed as ignored); contractor spray path `registry/machinery/hire-contractor.ts:1120` | source-verified |
| `LABOUR_FILING_IDS` covers pesticide-applicator filing | `labour-compliance.ts#LABOUR_FILING_IDS` :20–24, requirements :52–90, `fileLabourFiling` priced | source-verified |
| `heatInjuryFactor` raises injury risk | `safety-system.ts#heatInjuryFactor` :73; callers `safety-system.ts:58`, `labor-system.ts:825`; `safetyIncidentRate` at `labor-system.ts:287` | source-verified |
| Missing PPE / expired filing materially changes outcome and observable | activation refusal + `get_labour_compliance_status`; injury roll uses `ppeHazardFactor` (`labour-compliance.ts:185–205`) | source-verified |
| Health persists across Night | `worker.injury`/`.illness` decremented at Night (`labor-system.ts:713–727`), `workerAvailable` excludes them | source-verified |

## Trace

`buy_ppe` → `labourCompliance.ppe` stock → `ppeHazardFactor`/`sprayPPEStocked` → Night injury lottery (`safetyIncidentRate`) and spray activation gate → workers-comp claim to insurance/cash (`labor-system.ts#workersCompClaimCents`). Filings → `complianceRequirements` rows with enabling tools. No open finding.
