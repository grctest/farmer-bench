# Stage 5 — Health and breeding

**Question:** Do treatment/vet/disease reporting and husbandry vaccination/deworming enforce withdrawal, quarantine, standstill and movement certificates at every sale outlet, with recovery tools?

## Evidence matrix

| Claim | Source | Class | Status |
|---|---|---|---|
| Core health actions route through layered livestock handlers | `src/farmbench/tools/livestock/registry-livestock-husbandry.ts#manageLivestockHusbandry` line 81; follow-ups in `registry-livestock-followups.ts` line 76 | source-verified | Pass |
| `schedule_health_programme` / `run_herd_diagnostic` registered | `src/farmbench/engine/herd-health-programme.ts#scheduleHealthProgramme` line 97, `#runHealthDiagnostic` line 200; `tools/registry/herd-health.ts` | source-verified | Pass |
| Withdrawal days are calibrated and consumed by sale gates | `src/farmbench/engine/food-safety.ts` (`RESIDUE_TEST_FINE_CENTS`), `calibrated-livestock.ts#ANTIBIOTIC_WITHDRAWAL_DAYS` line 413; `livestockSaleGate` in `engine/livestock-sale-gate.ts:274` | source-verified | Pass |
| Single authoritative sale gate used by every outlet | `lat.md/v6-remediation.md` states `livestockSaleGate` enforces standstill/quarantine/withdrawal/certificate across spot, direct, elevator, auction, processor and cull; `registry-livestock-sales.ts` calls it | source-verified | Pass |
| `standstill_status`/movement certificate tools are registered | `src/farmbench/tools/registry/assignment-status.ts` / `animal-care.ts` entries; `LIVESTOCK_SALE_GATE_CODES` line 46 | source-verified | Pass |
| Poultry reproduce through the hatchery, not gestation | `engine/poultry.ts` hatchery functions; `advanced-reproduction.ts#breedable` line 116 accepts cow/ewe only | source-verified | Pass |

## Trace

- **Public tools:** `manage_livestock` (`treat`, `call_vet`, `report_disease`, `standstill_status`, `fec_test`/`drench`/`fly_control`/`housing_check`/`programme_status` where species-relevant), `husbandry_task` (`vaccinate`, `deworm`), `schedule_health_programme`, `run_herd_diagnostic`.
- **Handler:** layered; health programmes bounded by `MAX_HEALTH_TASKS_PER_HERD = 12` (`herd-health-programme.ts:63`).
- **Engine mutation:** treatment stamps, withdrawal clocks, health-task records, disease/quarantine state.
- **Night caller:** health task outcome advancement in `labor-system.ts` Night passes; `runHealthDiagnostic` is tool-driven.
- **Observation:** `get_herd_health_status`, care-due alerts naming enabling tools.
- **Ledger/NAV:** vet fees and treatment costs post to cash; withdrawal-blocked sales cannot move inventory or cash.

## What works

There is one authoritative sale gate, so a withdrawal-period or standstill block applies to `sell_product`, auction, processor delivery and live cull alike — no outlet-specific bypass was found in current source. Recovery is explicit: gate codes carry enabling tools (`livestockSaleEnablingTool`, `engine/livestock-sale-gate.ts:84`). Poultry reproduction correctly flows through the hatchery rather than gestation.

## What is broken or missing

`report_disease` and `standstill_status` are spread across the generic livestock router and the animal-care group, and the species-specific parasite actions are gated by sheep/cattle logic; a layer-only agent may see advertised actions that reject its species (e.g. `fec_test` on poultry). The withdrawal clock is measured in ticks and converted for display (`get_bee_treatment_guard` does this for bees), but a poultry treatment's exact sale-release day is not published by a dedicated status tool.

## Fix

Add a `get_poultry_health_status` read that reports withdrawal `untilDay`, quarantine/standstill state, and the enabling tool to clear each gate, and have the generic router return `SPECIES_NOT_APPLICABLE` (with the poultry alternative) for sheep-only aliases on layer/broiler herds.

## Regression scenarios

- **Positive:** treat a broiler, attempt `sell_product meat-chicken` inside withdrawal → `LIVESTOCK_SALE_GATE` refusal with enabling tool; after the window, the same sale settles cash once.
- **Negative:** `fec_test` on a layer returns a specific species-mismatch code with no state mutation and no cash charge.
