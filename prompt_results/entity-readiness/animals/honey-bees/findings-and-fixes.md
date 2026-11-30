# Findings and fixes — honey-bee colony (renewed analysis, 2026-11-30 current-source trace)

Every claim below is **source-verified** by direct reads of current `src/`; no runtime provider, dispatcher probe or full test suite was run. Severity per prompt §6; each remaining finding has an exact file/symbol fix and positive/negative regression scenarios.

## Still open in current source

## HB-01 — MEDIUM — Bee chores charge labour but bind no qualified worker

**Finding.** `manage_bees` actions post `labor`/`cash`; `extractionLabour` assumes a caller-supplied crew. `CARE_TASK_SPECS` contains no bee tasks and no `workerAvailable` call appears in the bee action paths.

**Fix.** Bind `workerAvailable` for bee feed/treat/split/harvest actions against `state.labour`, or document apiary labour as an owner-operated crew with an explicit capacity gate.

**Positive regression.** With one available qualified worker, `manage_bees action=harvest` charges once and stamps the lot. **Negative regression.** With no available worker, the action returns `WORKER_UNAVAILABLE` and posts no cash or lot.

## HB-02 — LOW — `assertApiaryContracts` citation drift

**Finding.** The function lives in `state/invariants-livestock.ts` and is imported/called by `state/invariants.ts`, not defined in `invariants.ts` as the brief states.

**Fix.** Correct the prompt/doc citation to the current owner.

**Positive regression.** The invariant hub rejects inconsistent contracts. **Negative regression.** There is no duplicate definition.

## HB-03 — MEDIUM — `buy_livestock` bee rejection uses a generic code

**Finding.** The `buy_livestock` bee branch at `registry-livestock-sales.ts:1423-1424` returns `VALIDATION_ERROR` with `data.reason` pointing to `manage_bees establish`. The redirect is real and non-destructive but has no dedicated machine-readable code.

**Fix.** Add `USE_APIARY_TOOL` as a distinct `code` while keeping the reason.

**Positive regression.** `buy_livestock species=bees` returns `USE_APIARY_TOOL`. **Negative regression.** A real livestock species is unaffected.

## HB-04 — MEDIUM — No dedicated pre-establishment siting brief

**Finding.** Forage/stand tools and `apiaryAlerts` disclose siting risk after placement; there is no single pre-`establish` brief for spray adjacency/mowed strips.

**Fix.** Add siting risk to the apiary observation before establishment with `manage_bees action=plan_move` as enabling tool.

**Positive regression.** Spray-adjacent/mowed-strip risk is surfaced before placement. **Negative regression.** An unconfigured site still establishes safely.

## HB-05 — MEDIUM — Two pollination fee authorities

**Finding.** Catalog `pollination_fee_cents_per_colony = 5000`; calibrated band 6500–9000 with 7750 baseline; settlement uses the calibrated fee. Both are intentional but the brief should say which applies at offer vs settlement.

**Fix.** Document 5000 as the catalog offer floor and 7750 as the calibrated settlement baseline.

**Positive regression.** An accepted contract settles at the calibrated baseline. **Negative regression.** No caller fee override is accepted.

## Resolved since the prior audit

- **Spray-adjacency drift exposure — RESOLVED:** `apiary-quality.ts#driftExposureForPlacement` is live from `bees.ts`, so siting risk is no longer purely advisory.
- **Certified low-drift buffer authority — RESOLVED:** `certifications.ts#POLLINATOR_LOW_DRIFT_MIN_BUFFER_M` is a published authority.
- **Apiary seam strengthening — RESOLVED:** `apiary-gates.ts#splitGate`, monotonic `B-NNN` colony ids with a high-water mark, and `contractBloomSpray` are live.
- **Pollination income posting — RESOLVED:** `bees.ts` posts `Apiary pollination income` for `direction:'rent-out'` contracts.

## Verified as current (not findings)

`updateColony`, `deriveSplitReady`, `deriveWinterRisk`, `consumeColonyWater`, `honeyGrade`, 30-colony ceiling, `hive_value_cents` charge, sensitivities and grade multipliers are live at source.
