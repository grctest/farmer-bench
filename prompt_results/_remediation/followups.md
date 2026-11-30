# Cross-task follow-ups discovered during implementation

- T01-03: wire `adviceBasisLockDecision`/`adviceHtaDecision` into `tools/registry/markets.ts` (`sign_marketing_contract`/`price_hta`) and `engine/marketing-contracts.ts`; consider `HEAT_RISK` code in `tools/tool-codes.ts` for hard heat refusal.
- T01-04: wire shared `equipmentDealerQuote` into `tools/registry/info-advice.ts#get_advice` and `tools/registry/machinery-repair.ts#repair_machine`; register `dealer` RNG stream in `core/rng.ts`.
- T01-05: wire `applyVariableRateZoneRatesToField` and `createLimeVraWorkOrders` into `tools/registry/observability-variable-rate.ts#variable_rate_apply`.
- T01-01: `request_consultation` is provider-visible via `exportToolSchemas` but not `listTools()` due to two existing strict tests; decide whether to update those tests in a later integration task.

## Batch 2/3 follow-ups
- T02-02: golden `tests/golden/noop-run.json` catalogHash needs refresh after adding lender catalog domain (regenerate at end).
- T02-05: expose `binPrepStamp` in `tools/registry/observability.ts#get_storage_status` (out of scope for that task).
- T02-03: remaining array-length `PROC-` ids in `livestock-processing.ts`, `registry-livestock-depth.ts`, `animal-care.ts`, `markets.ts`.
- T03-01: `tests/unit/entity-readiness/workers-cooperative-representative.test.ts` expects destructive default at cap; reconcile with new non-destructive DEFERRAL_CAP_REACHED behaviour.
- T03-05: `v6-finance-lease-insurance` expects PROGRAM_CONFLICT but new CRP gate returns MISSING_ACREAGE_REPORT (check intended precedence).
- T03-03: `lenderStandingTermFactor` undefined mentioned as pre-existing failure — verify after T03-04 (standing pricing) changes.

## Batch 4 follow-ups
- T04-01: wire CRP/EQIP engine gates into `tools/registry/programs.ts` (EQIP lag) and `tools/registry/leases.ts#enroll_crp`.
- T04-03: wire `disasterAidStatus` into `tools/registry/quotes.ts#get_disaster_aid_status`.
- Fix 4 pre-existing lat check errors in lat.md/finance-night.md, lat.md/information-programs.md, engine/calibrated-finance.ts, engine/flower-enterprise.ts at doc sync stage.

## Batch 5 follow-ups
- Golden `tests/golden/noop-run.json` catalogHash drift now confirmed from lender domain + potato.json + seed.json + certifications.json + markets.json + ecosystem catalog changes; regenerate at end.
- T05-01: `tests/unit/entity-readiness/animals-honey-bees.test.ts:429` expects potato pollinationSensitivity 0.5; update to 0.
- T05-03: `tests/unit/engine/nutrient-split-timing.test.ts` asserts expiredOverride bypass; update to new engine-owned expiry behaviour.
- T05-03: `plug-cut_flowers`/`plug-sunflower_flowers` SKUs added; verify flower enterprise prompts/docs at re-run stage.
- T05-04: weed ladder row currently defined in application-constraints.ts (catalog files out of scope); consider moving to validated catalog row later.
- T05-05: crop-completion.ts edited as necessary call site for planterPopulationFactor (outside listed files) — verify no conflict.

## Batch 7 follow-ups
- Catalog hash drift again (bee_supply.json); golden regeneration at end.
- T07-02: tool-codes.ts registered USE_APIARY_TOOL; check boundary test code inventory at end.
- T07-03: `tests/unit/w2-nutrition.test.ts:207` stale label-only TMR expectation; update.
- T07-03: copper composition table in-code (catalog data files out of scope); consider moving to catalog JSON later.
- T06-01 sale-tool call sites not passing state-derived buyer verdict; revisit in final integration.

## Batch 8 follow-ups
- T08-03: `tests/unit/workerfixes-fatigue-specialty.test.ts` (7 failures) calls hire_worker without catalog; update tests to pass catalog bands.
- T08-04: tool call sites `tools/registry/compliance.ts`, `labor.ts`, `species-husbandry.ts`, `transplants.ts` not wired to new observation reads; expose through status tools.
- T08-01: `tools/livestock/livestock.ts` registration added for quarantine_herd; verify tool-code inventory.
- T08-02: rankability telemetry bridge implemented; verify no duplicate log rows in final integration.

## Batch 9 follow-ups
- T09-01: register COOLING_REQUIRED in `tools/tool-codes.ts` so dispatcher calls don't become HARNESS_ERROR.
- T09-01: `tests/cut-hours.test.ts` harvests flowers without a cooler; update to build one or expect COOLING_REQUIRED.
- T09-03: `tools/registry/diversification.ts` alias both names to one handler; verify API manifest/tool count at end.

## Batch 10 follow-ups
- `tests/unit/tools/registry-inventory.test.ts` EXPECTED_TOOL_NAMES missing 14 new tool names; reconcile at end.
- Tool-code inventory tests report 25-26 unregistered codes; reconcile `tools/tool-codes.ts`, api-manifest.json and tests at end.
- T10-03: `machinery.ts` grew beyond file-size baseline; check final file-size gate.
- T10-04: `terminate_intercrop` left as direct mutation per plan (doc-only alternative) — verify final.
