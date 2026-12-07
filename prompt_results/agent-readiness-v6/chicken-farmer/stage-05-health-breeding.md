# Stage 5: Health and breeding

Disease, treatment, vaccination, quarantine/standstill/withdrawal and the hatchery (not gestation) as the poultry reproduction path.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Partial | `manage_livestock treat|call_vet|report_disease|standstill_status`, `husbandry_task vaccinate|deworm`, `schedule_health_programme`, `run_herd_diagnostic` documented. |
| Reachable | Not fully verified | Cash and certification prerequisites not re-traced. |
| Executed | Partial | Breeding for poultry is the hatchery path (stage 3); `manage_livestock breed` excludes non-breeding species by design. |
| Effective | Partial | Withdrawal gates sale through `engine/livestock-health.ts#withdrawalTicksRemaining`; HPAI is operator-ordered under `standard` and a realism draw under `realism_v1` (`lat.md/livestock-systems.md:107`). |
| Observable | Verified (doc) | `standstill_status`, herd health status and clinical-sick refusals (`CLINICAL_SICK_CODE`). |
| Settled | Partial | Vet/treatment fees post from cash; not re-probed. |
| Repeatable | Verified | Vaccination interval and bounded records. |

## Trace

- Public tool/action: health/breeding actions listed above; poultry reproduction via `manage_poultry set_eggs` → hatch.
- Registration/availability: `manage_livestock`, health-programme tools.
- Handler: `src/farmbench/tools/livestock/registry-livestock-husbandry.ts#manageLivestockHusbandry`, `engine/herd-health-programme.ts#runHealthDiagnostic`.
- Engine mutation: `engine/livestock-disease.ts#vaccinateHerd`, `engine/livestock-health.ts#recordTreatment`.
- Scheduler/Night caller: disease advance and health-programme due tasks on Night.
- Persisted state/invariants: treatment records, withdrawal stamps, quarantine.
- Observation/alert: herd health alerts, standstill status.
- Ledger/NAV: veterinary/cash postings.
- Source symbol: `src/farmbench/engine/herd-health-programme.ts#runHealthDiagnostic`.
- Evidence class: committed-artifact + source-verified symbol existence.

## Verdict

Not fully verified. The gates and recovery tools are documented and the main symbols exist; no fixed-seed run was executed to confirm the full treatment→withdrawal→sale recovery loop.
