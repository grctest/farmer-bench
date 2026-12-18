# Stage 5 - Health and biosecurity: best and worst

**Verdict: partially functional.** Treatments, withdrawal clocks, clinical-sickness holds, quarantine and the disease draw are live, but the HPAI catastrophe is not self-triggering and is clearable by a vet call, and the brooder/ammonia husbandry paths are defective. Findings: **BR-17 (High), BR-20 (Medium), BR-05 (Medium), BR-01 (High, cross-referenced)**.

Run identity as in `README.md`; no run was executed.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | `manage_livestock action=treat`, `call_vet`, `report_disease`, `depopulate`, `standstill_status`, `manage_feed_safety`; `issue_vet_script`; `perform_species_chore`; `schedule_health_programme`/`run_herd_diagnostic`. |
| Reachable | pass | `call_vet` requires a `vet_visit` script; `report_disease high_path_ai` requires a persisted disease record or approved evidence; depopulation requires an active reportable standstill. |
| Executed | pass | `src/farmbench/engine/livestock-health.ts#recordTreatment` persists courses, `#withdrawalTicksRemaining` gates sale, `src/farmbench/engine/livestock-disease.ts#advanceHerdDisease` rolls/advances disease each Night, `herdQuarantined` blocks movement. |
| Effective | partial | Withdrawal blocks every outlet through `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate`; but the calibrated HPAI response (depopulate, 6.2-mile zone, indemnity) is only reachable by an explicit report + depopulate, the natural draw is an ordinary 14-day quarantine (BR-20), and `call_vet` erases HPAI and its zone (BR-17). |
| Observable | partial | `HERD_INFECTION`, `HERD_PREVALENCE`, standstill status and withdrawal countdowns are published; there is no HPAI-specific alert naming `report_disease`, and the vet result does not disclose that it cleared a reportable disease.
| Settled | pass | Treatment and vet fees post to veterinary/cash; depopulation posts indemnity (cash/gov_payments) and a write-off; quarantine is a sale block, not a fee. |
| Repeatable | pass | Pathogens recur; vaccination records are bounded to five. |

## Trace

| Step | Exact source symbol | Evidence class | Detail |
|---|---|---|---|
| Tool/schema | `manage_livestock` actions `treat`, `call_vet`, `report_disease`, `depopulate`, `standstill_status`; `issue_vet_script` | source-verified | `treat` admits product/dose/route/duration/withdrawal; `depopulate` takes head or `all: true` (see BR-23 on schema parity). |
| Availability | `manage_livestock` requires a herd; `process_livestock` requires livestock. | source-verified | - |
| Handler | `src/farmbench/tools/livestock/registry-livestock-husbandry.ts` (treat), `src/farmbench/engine/livestock/call-vet.ts#callVetLivestock`, `src/farmbench/tools/livestock/registry-livestock-followups.ts#reportDiseaseFollowup`, `#depopulateFollowup` | source-verified | Vet charges 8,000c x reputation multiplier and clears disease; report orders standstill; depopulate plans and settles. |
| Engine mutation | `treatments[]`, `treatmentPrecision[]`, `disease`, `quarantineUntilDay`, `controlZoneMiles`, `standstillRadiusMiles`, head/value | source-verified | HPAI natural draw writes disease only; report writes the zone; depopulate removes head/value. |
| Scheduler/Night caller | `advanceHerdForTick` -> `advanceHerdDisease` (`poultryHpaiDrawEnabled: true`) -> `deriveClinicalSick`; `advancePredationNight` for hygiene; `advanceSpeciesChoresNight`. | source-verified | Aggregate incidence is discarded when a per-head table exists (individual detail). |
| Persisted state/invariants | `src/farmbench/engine/state/invariants-livestock.ts`; herd disease bounds; withdrawal courses bounded | source-verified | Clinical flag is persisted. |
| Observation | `HERD_INFECTION`, `HERD_PREVALENCE`, `standstillStatus`, withdrawal cause view | source-verified | No HPAI alert.
| Ledger/NAV | veterinary/cash; fines; depopulation indemnity; write-offs | source-verified | Indemnity is 50% of removed book value. |

## Findings

- **BR-17 (High)** - vet clears HPAI and its control zone.
- **BR-20 (Medium)** - natural HPAI is a 14-day quarantine, not the calibrated catastrophe, with no directing alert.
- **BR-05 (Medium)** - ammonia consequence unreachable / litter seam mismatch.

## Notes

- Best practice is reachable: clean brooder, fresh bedding, prompt vet care, full withdrawal compliance, vaccination programme, quarantine of bought stock.
- Worst practice is reachable: ignoring disease, stale bedding (predation seam), feeding a hazardous lot (material-vector marker), moving under standstill evasion (fine).
- A withdrawn or diseased batch cannot be rerouted to a live outlet: `liveHeadSaleGateBlock` passes `allowImmatureLiveSale` but not a quarantine/withdrawal override, and `saleGateForHerd` is checked before any cash or head moves.
- Not re-probed: actual HPAI draw or treatment outcome.
