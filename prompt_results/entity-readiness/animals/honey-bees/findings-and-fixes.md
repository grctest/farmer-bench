# Findings and fixes — honey-bee colony (rerun3 re-audit 2026-11-28)

Every current finding is **source-verified** by direct read; no runtime probe. Severity per prompt §6. Verified-current items and recent source changes at end.

## HB-01 — Bee chores charge labour but bind no qualified worker (Medium)

`manage_bees` actions post `labor`/`cash` (`tools/livestock/registry-livestock-bees-actions.ts`, `registry-apiary-harvest.ts`); `extractionLabour` (`apiary-quality.ts`) assumes a caller-supplied `crewSize` (default 1). `CARE_TASK_SPECS` (`care.ts`) contains no bee tasks and no `workerAvailable` call appears in bee action paths. A paid chore can proceed without a qualified, available worker.
- **Fix:** bind `workerAvailable` for bee actions (feed/treat/split/harvest) against `state.labour.workers`, or document apiary labour as an owner-operated crew with explicit hours and a capacity gate.
- **Positive:** with one available qualified worker, `manage_bees action=harvest` charges once and stamps the lot.
- **Negative:** with no available worker, action returns `WORKER_UNAVAILABLE` and posts no cash or lot.

## HB-02 — `assertApiaryContracts` citation drift (Low)

The function lives in `src/farmbench/engine/state/invariants-livestock.ts` and is imported/called by `state/invariants.ts`, not defined in `invariants.ts` as the brief states.
- **Fix:** correct the prompt/doc citation to the current owner.
- **Positive/negative:** invariant hub rejects inconsistent contracts; no duplicate definition.

## HB-03 — `buy_livestock` bee rejection uses a generic code (Medium)

`registry-livestock-sales.ts` returns `VALIDATION_ERROR` with `data.reason='use manage_bees establish for colonies'`. Redirection is real and non-destructive, but there is no dedicated machine-readable code.
- **Fix:** add `USE_APIARY_TOOL` as a distinct `code` while keeping the reason.
- **Positive:** `buy_livestock species=bees` returns `USE_APIARY_TOOL`. **Negative:** a real livestock species is unaffected.

## HB-04 — No dedicated pre-establishment siting brief (Medium)

Forage/stand-plan tools and `apiaryAlerts` disclose siting risk after placement; there is no single pre-`establish` siting brief for spray adjacency/mowed strips.
- **Fix:** add siting risk to the apiary observation before establishment with `manage_bees action=plan_move` as enabling tool.
- **Positive/negative:** spray-adjacent/mowed-strip risk surfaced before placement / unconfigured site still establishes safely.

## HB-05 — Two pollination fee authorities (Medium)

Catalog `pollination_fee_cents_per_colony=5000` (`apiary.json`); calibrated band 6500–9000 with 7750 baseline (`calibrated-livestock.ts`, `calibratedPollinationFeeCentsPerHive`); settlement uses the calibrated fee. Both are intentional; the brief should state which applies at offer vs settlement.
- **Fix:** document 5000 as the catalog offer floor and 7750 as the calibrated settlement baseline.
- **Positive:** accepted contract at calibrated baseline. **Negative:** no caller fee override.

## Verified as current (no finding)

- `updateColony`, `deriveSplitReady`, `deriveWinterRisk`, `consumeColonyWater`, `hiveMoveStress`, `pollinationFactor`, `effectiveHives`, `forageWeatherFactor`, `apiaryBloomActive`, `honeyGrade` (`apiary-quality.ts`), `honeyGradeFromHiveState` all exist and are live.
- `manage_bees establish` charges `hive_value_cents` (25000) once, enforces the 30-colony ceiling, writes `apiary.json` records.
- Sensitivities (pumpkin 1, canola/sunflower/potato/alfalfa 0.5, soybean 0.25), treatment/withdrawal/requeen clocks and grade multipliers (1.0/0.9/0.72/0.4) match the brief at source.

## Recent source change (source-verified, not a finding)

- `engine/apiary-gates.ts` adds `splitGate` (single split-timing authority), `allocateColonyId`/`withColonyHighWater` (monotonic B-NNN ids so winter loss cannot reuse an id), and `contractBloomSpray` (bloom breach from active/complete spray work orders). `bees.ts` posts `Apiary pollination income` (cash debit / custom_work credit) for `direction:'rent-out'` contracts. These strengthen the seam; no finding resolved by them.
