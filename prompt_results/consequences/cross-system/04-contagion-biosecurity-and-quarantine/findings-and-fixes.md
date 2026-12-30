# Findings and fixes

Re-derived on 2026-12-28 from the current tree for `prompts/consequences/cross-system/04-contagion-biosecurity-and-quarantine.md`. All findings are `source-verified`; runtime behaviour was not re-probed.

## Resolved since prior audit

The prior report at this path was a placeholder static-anchor pass (dated 2026-12-28) that filed **no behavioural findings** (summary: "No static-reference findings were found"). There is therefore no previously filed consequence finding to mark resolved. All findings below are new in this pass. No old finding is claimed resolved with a new symbol; every prior prompt-level recommendation (sale gate, withdrawal, residue, waste) was already implemented and is verified as present in the current tree (`verification.md`).

- Still open from the anchor-only pass: none (it filed none).
- New in this pass: F1–F8 below.

---

## F1 — High — `rehome_livestock` bypasses every biosecurity gate

- **Exact file/symbol:** `src/farmbench/tools/registry/animal-care.ts:1782` (`rehome_livestock` tool entry/handler); `removeHead(paid, herdId, headCount)` at `:1860`; `recordHerdMovementInState(writtenOff, herdId, { kind: 'transfer', ... })` at `:1866`.
- **Caller chain:** `rehome_livestock.invoke` → `payCost(state, ..., 'professional_fees')` → `removeHead(paid, herdId, headCount)` → `recordLivestockWriteOff` → `recordHerdMovementInState` → `adjustReputation`.
- **Persisted before → after:** before: herd may carry `disease.quarantined: true`, `quarantineUntilDay > ordinal`, an active `treatments[]` withdrawal, `clinicalSick: true`, or `individuals[].healthStatus === 'dead'`. After: `herd.head` reduced (or herd removed at zero), `valueCents` written off, `movements` gains a `transfer` row; no gate ran and no hold was checked. `parseAnimalScope` result is written as `animalIds` on the text response only, while `removeHead` is called without `animalIds`, so the wrong animals can leave.
- **Ledger/NAV effect:** fee debited to `professional_fees`/cash; book value debited to `losses` and credited to `livestock`; NAV falls; no fine and no receipt.
- **Evidence class:** `source-verified`.
- **Fix:** call `liveHeadSaleGateBlock(state, herd, scope.animalIds)` (or `livestockSaleGate` directly) and `lotFoodSafetyBlock` before `payCost`, refusing `QUARANTINE_BLOCK`/`STANDSTILL_BLOCK`/`WITHDRAWAL_*`/`CLINICAL_SICK`/`DEADSTOCK_NOT_SALEABLE`; pass `scope.animalIds` into `removeHead`/`removeHeadAndValue`; transfer any remaining disease/quarantine/withdrawal stamps to the recipient only if a lawful transfer exists, otherwise refuse the transfer while a hold is active. Add the refusal to the tool's `data.enablingTool` mapping.
- **Negative regression (must fail closed):** seed herd with `disease.quarantined: true` (and separately with an active treatment withdrawal); call `rehome_livestock`; assert return code is `QUARANTINE_BLOCK`/`WITHDRAWAL_BLOCKED`, `herd.head`, `ledger.postings.length` and `cashCents` unchanged.
- **Positive regression (must still work):** clean herd with no holds; call `rehome_livestock`; assert fee posted once, head reduced by `headCount`, `transfer` movement recorded, write-off equals removed book value.

---

## F2 — High — material-vector episode never ends or clears

- **Exact file/symbol:** `src/farmbench/engine/livestock-movements.ts:607` `appendMaterialVectorEpisode`; `:704` `activeMaterialVectorEpisode`; consumed by `src/farmbench/engine/livestock-sale-gate.ts:599-624` (`livestockSaleGate`, `QUARANTINE_BLOCK`).
- **Caller chain:** `manage_livestock action=feed` (`src/farmbench/tools/livestock/registry-livestock.ts:1010-1040`) → `resolveMaterialVectorExposure` → `transferMaterialVectorExposure` (`livestock-movements.ts:648`) → `appendMaterialVectorEpisode`; then any `livestockSaleGate` caller → `activeMaterialVectorEpisode`.
- **Persisted before → after:** before: clean herd. After: `healthEpisodes[]` gets a `HealthEpisodeState` with `startedYearIndex`/`startedDay`/`vectorKind: 'material'`/`materialLotId` and `herd.materialVectorEpisodeIds` gains `MATVEC-<lot>-<year>-<day>`. `activeMaterialVectorEpisode` checks `episode.endedYearIndex === undefined || episode.endedDay === undefined` as `null` end, and **no code in `src/` writes `endedYearIndex`/`endedDay`** (verified by `rg`). The marker's 14-day freshness window (`MATERIAL_VECTOR_MARKER_FRESH_DAYS`) eventually stops, but the episode block never does.
- **Ledger/NAV effect:** no ledger charging entry; every future live sale/auction/processor delivery of that herd returns `QUARANTINE_BLOCK`, so the herd's book value is permanently unrealisable.
- **Evidence class:** `source-verified`.
- **Fix:** add a single clearance writer (e.g. `clearMaterialVectorEpisode`) that stamps `endedYearIndex`/`endedDay` only after persisted evidence: contaminated lot disposed/replaced (`husbandry_task action:dispose` / `manage_livestock action=manage_feed_safety dispose`), feed lot cleared, and optionally a paid vet/diagnostic pass. Expose an enabling tool in the refusal and bound the episode with a published max window as a backstop. Also have the Night tick (`src/farmbench/engine/livestock-tick.ts:1985`) call `appendMaterialVectorEpisode` so the `healthEpisodes` row matches the marker.
- **Negative regression:** feed a contaminated lot; run two Night ticks; assert `livestockSaleGate` still returns `QUARANTINE_BLOCK` with the episode id and the lot is not saleable.
- **Positive regression:** after disposing the contaminated lot and running the clearance action, assert `endedYearIndex`/`endedDay` are set and `livestockSaleGate` returns `OK`.

---

## F3 — High — `livestock_disease` event outbreak is not persisted as disease or quarantine

- **Exact file/symbol:** `src/farmbench/engine/livestock-tick-helpers.ts:82` `diseasePenalties` (`if (night && diseaseOutbreak && !ranging) { diseaseHealthPenalty = 1; diseaseMortality = CONFINED_OUTBREAK_MORTALITY_PER_DAY; ... }`); called from `src/farmbench/engine/livestock-tick.ts:1236`; event read at `src/farmbench/engine/livestock.ts:417`.
- **Caller chain:** event `livestock_disease` → `createLivestockSystem` sets `diseaseOutbreak` → `advanceHerdForTick` → `diseasePenalties` (no state write).
- **Persisted before → after:** before/after: no `herd.disease`, no `healthEpisodes`, no `quarantineUntilDay`; only `healthPct` and mortality change. `livestockSaleGate` still returns `OK`.
- **Ledger/NAV effect:** mortality head loss/write-down occurs through the normal tick, but the animal remains sellable and has no quarantine.
- **Evidence class:** `source-verified`.
- **Fix:** when the outbreak event applies, write a persisted `HerdDiseaseState` (pathogen, severity, `daysRemaining`, `quarantined: true`) via the same writer used by `advanceHerdDisease`/`orderStandstill`, append a `HealthEpisodeState` with `startedYearIndex`/`startedDay`, and surface the alert. Do not depend on `diseasePenalties` alone.
- **Negative regression:** with `events` containing active `livestock_disease`, run one Night tick; assert `herd.disease` exists, `quarantined === true`, and `livestockSaleGate` returns `QUARANTINE_BLOCK`.
- **Positive regression:** with no active event, the same herd keeps no `disease` state and remains saleable when otherwise clean.

---

## F4 — High — dead-stock clock selects the newest death, masking older undisposed deaths

- **Exact file/symbol:** `src/farmbench/engine/livestock-husbandry.ts:1520` (`const outstandingDeath = Math.max(...pairing.remainingDeaths)` in `disposalClock`); `:1604` (`const outstandingDeath = Math.max(...outstandingOrdinals)` in `staleDisposalClock`).
- **Caller chain:** `husbandry_task action=dispose` (`src/farmbench/tools/registry/animal-care.ts:709`) → `disposalClock`; `disposalCompoundingPreview` (`livestock-husbandry.ts:1630`) and Night `disposalCompoundCharge` path → `staleDisposalClock`.
- **Persisted before → after:** example: `death` movements on days 1 and 10 with no disposal. Remaining deaths `[1, 10]`. `Math.max` returns `10`, so `hoursElapsed = (20 - 10) * 24 = 240 h` (10 days) — actually still late for 10 days > 24-72 h; re-evaluate with day 1 and day 20 at day 21: `max=20` → 24 h elapsed → `deadStockCompliance` true → `DISPOSAL_OK` even though day-1 death is 20 days stale. Partially disposed cases also mis-pair.
- **Ledger/NAV effect:** `LATE_DISPOSAL_FINE_CENTS` (15,000) and recurring disposal compounding are not posted on the stale death; NAV understates the loss/liability.
- **Evidence class:** `source-verified`.
- **Fix:** use `Math.min(...remainingDeaths)` (oldest outstanding death) in both `disposalClock` and `staleDisposalClock`. Also in `advanceWasteNightTick` (`src/farmbench/engine/waste-system.ts:689`) replace fixed `deadStockDeadlineHours(0.5)` with per-herd `deadStockDeadlineHours(deadStockConditionSeverity(...))` so the Night inspection and observation readout agree.
- **Negative regression:** deaths on day 1 and day 20, check at day 21; assert `disposalClock` reports `DISPOSAL_LATE` / `staleDisposalClock` returns a stale entry and the fine/charge posts.
- **Positive regression:** one death on day 20 checked on day 20; assert `DISPOSAL_OK` and no fine.

---

## F5 — Medium — herd disease has no episode start stamp and `HealthEpisodeState` is written only for material vectors

- **Exact file/symbol:** `HerdDiseaseState` (`src/farmbench/engine/state/herd-care-state.ts:76`) has no `startedYearIndex`/`startedDay`; `advanceHerdDisease` (`src/farmbench/engine/livestock-disease.ts:389`) writes only herd fields; `appendMaterialVectorEpisode` (`src/farmbench/engine/livestock-movements.ts:607`) is the sole `healthEpisodes` writer (verified: `rg healthEpisodes src/farmbench`).
- **Caller chain:** `advanceHerdForTick` → `advanceHerdDisease` (new infection) — no episode row; `orderStandstill`/`recordHerdDiagnostic` — no episode row.
- **Persisted before → after:** `HerdState.disease` exists but cannot be dated; `healthEpisodes` only contains material-vector entries (and those cannot end — F2).
- **Ledger/NAV effect:** none directly; audit/history, "episode `startedYearIndex` survives rollover" and diagnostics provenance cannot be satisfied.
- **Evidence class:** `source-verified`.
- **Fix:** in `advanceHerdDisease` when `newInfection !== null` (and in `reportDiseaseFollowup` when a standstill is ordered), append a `HealthEpisodeState` (`pathogen`, `herdId`, `startedYearIndex`, `startedDay`, optional `vectorKind`) and, on clearance/depopulation, stamp `endedYearIndex`/`endedDay`. Keep the bounded array.
- **Negative regression:** trigger an infection; assert `healthEpisodes` contains an episode with matching `herdId`, `pathogen` and start date; assert `disease` has a persisted start (new field or linked episode).
- **Positive regression:** clear the disease; assert an ended episode exists and the herd is saleable.

---

## F6 — Medium — alternate consumers do not resolve source-herd withdrawal/residue from state

- **Exact file/symbol:** `lotConsumptionBlock` (`src/farmbench/engine/food-safety.ts:928`) only runs `residueTestOutcome` when `options.seed !== undefined` and defaults `withdrawalActive: options.withdrawalActive ?? false` (`:958-970`); `sharedOutletLotBlock` (`:1016`) forwards optional withdrawal only.
- **Caller chain (omitting `withdrawalActive`):** `donationOutletDecision` (`src/farmbench/engine/community.ts:292`), `neighbourSaleBlock` (`:404`), `insuranceOutletLotDecision` (`src/farmbench/tools/registry/insurance.ts:122`), `droughtOutletLotBlock` (`src/farmbench/engine/water-rights.ts:491`), `milkOutletBlock` (`src/farmbench/engine/dairy-operations.ts:868`), `fishLotConsumptionBlock` (`src/farmbench/engine/animal-enterprises.ts:1638`); `community.ts` donation tool (`src/farmbench/tools/registry/community.ts:1497`) passes seed when available but not withdrawal.
- **Persisted before → after:** a residue-required lot (milk, eggs, pork, meat-chicken, lamb, cull-cow, beef-calf, spent-hens, graded-carcass, honey_extracted, processed_*) with source herd in `treatments` but no persisted `residueTestResult` and a seed-less call passes `lotConsumptionBlock`; the source withdrawal is not consulted because the lot cannot see herd treatments.
- **Ledger/NAV effect:** a donated/alternative outlet can move a lot without the residue fine (30,000 c) and potentially realize value despite a hold; no sale proceeds but value is not refused.
- **Evidence class:** `source-verified`.
- **Fix:** inside `lotConsumptionBlock`/`sharedOutletLotBlock`, accept a state/livestock context and resolve `matchingWithdrawalActive` or `lotWithdrawalProbe` from `state.livestock` and the lot's source herd ids (`origin.herdId`, `processedFromLotId`, `sourceHerdIds`), mirroring `livestockResidueTest` (`livestock-sale-gate.ts:196`). Make a seed required to run the seeded test or fail closed (`RESIDUE_HOLD_ACTIVE`) when `residueTestRequired(lot.productId)` is true and neither a persisted result nor a seed/withdrawal probe exists.
- **Negative regression:** create a milk/egg lot whose source herd has an active withdrawal, no persisted residue result, and call the donation/neighbour outlet without a seed; assert refusal (`RESIDUE_HOLD_ACTIVE`/`WITHDRAWAL_ACTIVE`) and no inventory change.
- **Positive regression:** with a clean source herd and persisted passing residue result, the same outlets accept the lot and settle once.

---

## F7 — Low — natural poultry HPAI draw is enabled under `standard`, contradicting documentation

- **Exact file/symbol:** `src/farmbench/engine/livestock-tick.ts:1172` (`poultryHpaiDrawEnabled: true`); `POULTRY_HPAI_ANNUAL_RISK = 0.001` (`src/farmbench/engine/livestock-disease.ts:31`). Doc: `lat.md/livestock-systems.md:111` states "adds no natural poultry HPAI draw under `standard`".
- **Caller chain:** `advanceHerdForTick` → `advanceHerdDisease` → HPAI draw branch.
- **Persisted before → after:** on a hit, `HerdDiseaseState` with `pathogen: 'high_path_ai'`, `severity: 1` (poultry), `daysRemaining: REPORTABLE_STANDSTILL_DAYS`, `quarantined: true`, `controlZoneMiles: 6.2`.
- **Ledger/NAV effect:** possible 30-day standstill, 6.2-mile zone and depopulation indemnity under the `standard` ruleset.
- **Evidence class:** `source-verified`.
- **Fix:** either gate `poultryHpaiDrawEnabled` behind the `realism_v1` ruleset/profile or update `lat.md/livestock-systems.md` to state standard is eligible.
- **Negative regression:** standard config with a poultry herd — the draw is deterministic for the seed; assert whether the branch is reachable matches the published ruleset contract.
- **Positive regression:** `realism_v1` — assert the draw remains eligible.

---

## F8 — Low — dead-stock deadline authority split between Night inspection and observation

- **Exact file/symbol:** `src/farmbench/engine/waste-system.ts:689` uses fixed `deadStockDeadlineHours(0.5)`; `src/farmbench/engine/observe-views.ts:2351` uses `deadStockConditionSeverity`; `src/farmbench/engine/livestock-husbandry.ts:1527-1533` uses `deadStockConditionSeverity`.
- **Caller chain:** `advanceWasteNightTick` → `deadStockOverdue`; observation disposal slice → per-herd deadline.
- **Persisted before → after:** same death can be shown "overdue" in observation (severity-derived) while the Night inspection still treats it as inside the fixed 48 h window.
- **Ledger/NAV effect:** delays or misses the `WASTE_INSPECTION` duty charge; inconsistent NAV-adjacent liability.
- **Evidence class:** `source-verified`.
- **Fix:** in `advanceWasteNightTick`, compute `deadStockDeadlineHours(deadStockConditionSeverity({ healthPct: herd.healthPct, diseaseSeverity: herd.disease?.severity }))` per herd, matching `observe-views`.
- **Negative regression:** herd with `healthPct: 50` and a death at `t = 0`; inspect at `t = 60 h` — assert observation and Night use the same deadline and both classify overdue.
- **Positive regression:** healthy herd at `t = 24 h` — both classify inside window.

---

## Cross-reference

Each finding's regressions are source assertions; no test files were added or modified (prompt forbids it). Gate docs carry the full trace tuples.

