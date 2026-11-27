# Findings and fixes — honey-bee colony

Evidence: source-verified; no runtime probe.

## HB-01 — Bee chores charge labour but do not bind a qualified worker (Medium)

`manage_bees` actions post `labor`/`cash` in `tools/livestock/registry-livestock-bees-actions.ts:1343-1349` and `tools/livestock/registry-apiary-harvest.ts:317-329`; `extractionLabour` (`apiary-quality.ts:178`) assumes a crew size (default 1). `CARE_TASK_SPECS` (`engine/care.ts:19-35`) contains no bee tasks, and no `workerAvailable` call appears in the bee action paths. A paid chore can proceed without a qualified, available worker.
- **Fix:** bind `workerAvailable` for bee actions (feed/treat/split/harvest) against `state.labour.workers`, or document that apiary labour is an owner-operated crew with explicit hours and add a capacity gate.
- **Positive regression:** with one available qualified worker, `manage_bees action=harvest` charges once and stamps the lot.
- **Negative regression:** with no available worker, the action returns `WORKER_UNAVAILABLE` and posts no cash or lot.

## HB-02 — `assertApiaryContracts` citation drift (Low)

The function lives in `src/farmbench/engine/state/invariants-livestock.ts:514` and is imported/called by `state/invariants.ts:87`, `:140`, not defined in `invariants.ts`.
- **Fix:** correct the prompt/doc citation to the current owner. Positive/negative: invariant hub rejects inconsistent contracts; no duplicate definition.

## HB-03 — `buy_livestock` bee rejection uses a generic code (Medium)

`registry-livestock-sales.ts:1419-1425` returns `VALIDATION_ERROR` with `data.reason='use manage_bees establish for colonies'`. Redirection is real and non-destructive, but there is no dedicated machine-readable code.
- **Fix:** add `USE_APIARY_TOOL` (or similar) as a distinct `code` while keeping the reason.
- **Positive:** `buy_livestock species=bees` returns `USE_APIARY_TOOL`. **Negative:** a real livestock species is unaffected.

## HB-04 — No dedicated pre-establishment siting brief (Medium)

Forage/stand-plan tools disclose risk after placement; there is no single pre-`establish` siting brief for spray adjacency/mowed strips.
- **Fix:** add siting risk to the apiary observation before establishment with `manage_bees action=plan_move` as enabling tool.

## HB-05 — Two pollination fee authorities (Medium)

Catalog `pollination_fee_cents_per_colony=5000` (`apiary.json:9`); calibrated band 6500–9000 with 7750 baseline (`calibrated-livestock.ts:306`, `:341-347`); settlement uses the calibrated band (`bees.ts:1560`). Both are intentional, but the brief should state which applies at offer vs settlement.
- **Fix:** document 5000 as the catalog offer floor and 7750 as the calibrated settlement baseline; add a test that settlement uses the calibrated path.
- **Positive:** accepted contract at 7750 baseline. **Negative:** no caller fee override.

## Verified as current

- All primary engine symbols (`updateColony`, `deriveSplitReady`, `deriveWinterRisk`, `consumeColonyWater`, `hiveMoveStress`, `pollinationFactor`, `effectiveHives`, `forageWeatherFactor`, `apiaryBloomActive`, `honeyGrade`, `honeyGradeFromHiveState`) exist and are live.
- Sensitivities, treatment/withdrawal/requeen clocks and grade multipliers match the brief at source.
