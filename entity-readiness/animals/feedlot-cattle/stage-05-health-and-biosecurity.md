# Stage 5 — Health and biosecurity (best and worst)

**Stage verdict: Fully functional (source-verified).** Treatment persistence, withdrawal-gated sale, disease progression/quarantine, welfare scoring and a fee-settling vet call are all wired through live callers.

## Evidence matrix

| Claim | Evidence class | Source | Finding |
|---|---|---|---|
| `recordTreatment` persists care | source-verified | `src/farmbench/engine/livestock-health.ts:33-61`; handler `tools/livestock/registry-livestock-husbandry.ts:943` (`treatLivestock`) | — |
| `withdrawalTicksRemaining` blocks sale | source-verified | `livestock-health.ts:64-72`, `:90-134`; `saleGateForHerd` `livestock-cohorts.ts:1298`; `livestockSaleGate` `livestock-sale-gate.ts:292-310` | — |
| `advanceHerdDisease` live | source-verified | `engine/livestock-disease.ts:133-207`; called `livestock-tick.ts:751-764` | — |
| `herdWelfare` reflects condition/pen | source-verified | `engine/livestock-welfare.ts:88-110`; used by processor handlers `markets.ts:1035`, `registry-livestock-depth.ts:522-540` | — |
| `callVetLivestock` reachable + fee settles | source-verified | `registry-livestock-husbandry.ts:835-893`, dispatched at `:1506` as `manage_livestock action:call_vet`; ledger `:860-868`, cash sync `:878-881` | — |
| Withdrawal cannot be bypassed via carcass outlet | source-verified | `livestockSaleGate` called by `send_to_processing` `markets.ts:991`, `process_livestock` `animal-care.ts:840`, `sellLivestockProduct` `registry-livestock-sales.ts:221`, `processor_delivery` `registry-livestock-depth.ts:462` | — |

## Full trace

- **Public tool / exact schema.** `manage_livestock` with actions `treat` (product, doseMlPerHead, route, withdrawalTicks), `call_vet`, `vaccinate`, `report_disease`, `standstill_status`, `inspect`, `depopulate` (`tools/livestock/livestock.ts:17`); `husbandry_task` (`animal-care.ts:219`); `schedule_health_programme`/`run_herd_diagnostic` (`lat.md/livestock-systems.md:55`). Fallback keys include `withdrawalTicks`, `doseMlPerHead`, `route`, `pathogen`, `severity`, `standstillDays` (`input-schema-fallbacks.ts:277-335`).
- **Registration / availability.** Single `manage_livestock` registration; action dispatch table at `registry-livestock-husbandry.ts:1506`; `livestockSaleGate` is the single authoritative gate (`livestock-sale-gate.ts:1-7`).
- **Dispatcher path.** Standard `invokeTool` chain; `manage_livestock` requires `livestock` domain (`registry.ts:503`), enabling tool `buy_livestock` on rejection (`dispatcher.ts:1084-1086`).
- **Handler.** `treatLivestock` `registry-livestock-husbandry.ts:943` calls `recordTreatment`; `callVetLivestock` `:835` charges 8000¢ to `veterinary` account and clears disease + adds 10 health; `report_disease`/vaccinate routes in the same table.
- **Engine mutation.** `advanceHerdDisease` at night (`livestock-tick.ts:751`) with density/quarantine; `diseasePenalties` `:779-787`; treatment records persist on `herd.treatments`; welfare from `herdWelfare`/`welfareIndex` gates delivery `registry-livestock-depth.ts:525-540`.
- **Scheduler / Night caller.** `createLivestockSystem` in standard system set (`systems.ts:184-186`); `advanceHerdDisease` gated on `night` at `livestock-tick.ts:751`.
- **Persisted state + invariants.** `herd.treatments[]`, `herd.disease`, `herd.vaccinations`, `herd.healthPct`, `herd.parasiteProgramme`; `assertStateInvariants` + livestock invariant helpers `invariants-livestock.ts`.
- **Observation / alert.** `get_herd_status` publishes withdrawal/treatment and standstill (`foundation.ts:104`); notices `HERD_INFECTION` (`livestock-tick.ts:765-777`), enabling tools via `livestockSaleEnablingTool` (`livestock-sale-gate.ts:66-79`).
- **Ledger / NAV.** Vet fee posts `veterinary` debit / `cash` credit `:860-868`; treatments themselves may post product costs in the handler; no receivable. Welfare premium reaches sale price through `welfarePremiumMultiplier` (`livestock-processing.ts:656`).
- **Exact symbols.** `recordTreatment`/`withdrawalTicksRemaining`/`checkLivestockSaleAllowed` `engine/livestock-health.ts:33/64/90`; `advanceHerdDisease` `engine/livestock-disease.ts:133`; `herdWelfare` `engine/livestock-welfare.ts:88`; `callVetLivestock` `tools/livestock/registry-livestock-husbandry.ts:835`; `livestockSaleGate` `engine/livestock-sale-gate.ts:236`.
- **Evidence class:** source-verified; runtime not re-probed.

## Gate assessment

| Gate | Result | Note |
|---|---|---|
| Exposed | Pass | All action aliases present in one action table. |
| Reachable | Pass | Requires herd; enabling tools named; cash gate for vet fee. |
| Executed | Pass | Disease advances nightly; vet fee settles. |
| Effective | Pass | Withdrawal/quarantine block every sale outlet from persisted truth. |
| Observable & recoverable | Pass | Specific codes `WITHDRAWAL_BLOCKED`, `QUARANTINE_BLOCK`, `STANDSTILL_BLOCK`, `CERTIFICATE_REQUIRED`. |
| Settled & durable | Pass | Ledger + cash sync; treatments survive ticks. |
| Repeatable & economical | Pass (source) | Recovery after withdrawal expiry is deterministic; economics not probed. |
