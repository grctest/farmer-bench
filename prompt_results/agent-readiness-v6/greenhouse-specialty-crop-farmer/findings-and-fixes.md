# Findings and fixes — greenhouse (source-only; regressions proposed, none executed)

Severity: Critical = core-loop blocker/corruption/crash/money-mint; High = advertised capability dead/misleading, exploitable, major compliance; Medium = partial mechanic/hidden state/material friction; Low = localized drift. No Critical found in this scenario.

## GRH-01 (High, historical lead re-verified) — No fixed-seed protected-cultivation margin
- **Evidence:** Capital/energy constants in `engine/protected-cultivation.ts#PROTECTED_STRUCTURES` (greenhouse 6,000,000c/acre, 900c/night) + `engine/greenhouse-climate.ts#CLIMATE_ENERGY_CENTS` (heat 2,400c×factor≤2/night). Prompt note lists GRH-01 still open; audited docs contain no fixed-seed protected persona run. README reference baseline is a generic driver (committed-artifact, unprofitable seeds 1–3) — not this persona.
- **Fix:** Add a committed fixed-seed greenhouse persona lane (seed recorded, 365d) publishing cash/NAV bridge (structure+line capital, energy by mode, transplant/postharvest costs vs direct/specialty receipts) in `validity/persona-lanes.ts`-style harness; calibrate or republish profiles if the lane cannot repay. Owner: `engine/protected-cultivation.ts#PROTECTED_STRUCTURES`, `engine/postharvest.ts#POSTHARVEST_LINES`.
- **Proposed regression (positive):** fixed-seed lane completes 365d, terminal NAV ≥ opening NAV, energy+capital lines reconcile to ledger accounts.
- **Proposed regression (negative):** heat-mode lane with cash < nightly energy must surface a notice/shortfall flag (not silent skip) and fail the profitability gate.

## GRH-02 (High) — Climate-managed structures double-charged Night energy
- **Evidence:** `engine/automation.ts#runNightAutomations` (scheduler Night, runs first) calls `advanceProtectedNight` for all structures when no aggregated memo exists; `engine/greenhouse-climate.ts#advanceGreenhouseNight` (labor-system Night) then charges climate energy per climate field. Climate postings (`Greenhouse energy: …`) don't match the automation guard memo (`Protected-structure energy`), so both charges land. Also `chargeGreenhouseEnergy` silently skips when cash-insufficient.
- **Fix:** In `runNightAutomations`, exclude structures whose field has `greenhouseClimate` (or make `advanceProtectedNight` accept an exclusion set), and align the memo guard to either posting; add a once-per-night notice when climate energy is skipped for insufficient cash. Symbols: `automation.ts#runNightAutomations`, `protected-cultivation.ts#advanceProtectedNight`, `greenhouse-climate.ts#advanceGreenhouseNight#chargeGreenhouseEnergy`.
- **Proposed regression (positive):** climate greenhouse in `closed` mode posts exactly one utilities debit of 800c×factor that night (ledger query), unmanaged tunnel still posts 100c flat.
- **Proposed regression (negative):** cash below one night's climate energy → no utilities posting, one `GREENHOUSE_ENERGY_SKIPPED` notice, state invariant clean.

## GRH-03 (High) — Published protected yield multipliers cannot exceed the [0,1] quality clamp
- **Evidence:** `PROTECTED_STRUCTURES.yieldMultiplier` 1.35/1.18/1.1/1.06 (`protected-cultivation.ts#protectedYieldFactor`) is multiplied into `physicalQualityRaw` in `engine/agronomy.ts` (~line 1716) and then clamped `Math.min(1, …)`. Lat `crop-operations.md` acknowledges the clamp defensively, but tool/profile text still publishes >1 multipliers as the yield effect (`build_protected_structure` description: "improve field quality").
- **Fix:** Either (a) apply protected factor after the clamp as a bounded yield scalar in `yield.ts#yieldPotential` path (cap e.g. 1.35× with frost/disease offsets), or (b) republish profiles as ≤1 recovery factors and fix descriptions/status text. Owner: `engine/agronomy.ts` physical-quality composition + `protected-cultivation.ts#PROTECTED_STRUCTURES`.
- **Proposed regression (positive):** identical field/stand with/without greenhouse (same seed/day) shows yieldPotential ratio ≈ published multiplier (option a) on a low-stress day.
- **Proposed regression (negative):** multiplier never drives quality >1 where the channel is a probability (assert clamp still holds for disease/pest channels).

## GRH-04 (Medium) — Postharvest premium is book-value only in common case
- **Evidence:** `engine/postharvest.ts#processHarvestLot` credits premium to `other_income`/`inventory` (no cash); `engine/market-sale-paths.ts#settledLotPriceCents` pays `min(book/unit, gradeAdjustedMarket)`. Grade A already 0% discount (`engine/grade-discounts.ts`), so premium cash = 0 when book ≥ market, while labour+energy+trim are real costs.
- **Fix:** Either pay the line premium as a settled-price uplift inside `settledLotPriceCents` via a persisted lot stamp (e.g. `gradedPremiumPct` read as state-derived factor ≤1.2 like sugar beet), or reword tool/profile text to "book-value uplift, capped at market" and surface expected payable in `get_postharvest_status`. Symbols: `postharvest.ts#processHarvestLot`, `market-sale-paths.ts#settledLotPriceCents`, `tools/registry/crop-animal-expansion.ts#get_postharvest_status`.
- **Proposed regression (positive):** A-grade lot through wash_pack sells for ≥ unprocessed A-grade lot cash, net of processing cost, at fixed market.
- **Proposed regression (negative):** caller-supplied premium/price keys on `process_harvest_lot`/`sell_direct` cannot raise payable above the stamped premium (ignoredArgs echoed).

## GRH-05 (Medium) — Transplant catalog excludes most protected crops
- **Evidence:** `engine/transplants.ts#TRANSPLANT_CROPS` = pumpkin, dry_bean, potato, sugar_beet, cut_flowers, sunflower_flowers only. `raiseTransplants` rejects others (`UNKNOWN_CROP` at tool layer).
- **Fix:** Extend `TRANSPLANT_CROPS` with published profiles (daysToReady, window, cost/cell, bonus) for high-value protected crops present in the crop catalog, or document the restriction in `raise_transplants` description + `get_*` guidance. Owner: `engine/transplants.ts#TRANSPLANT_CROPS` (+ provisional register rows).
- **Proposed regression (positive):** each new profile raises, matures, plants via `plant_transplants`, and applies capped bonus in `applyPlantCompletion`.
- **Proposed regression (negative):** crop with no profile still rejects `UNKNOWN_CROP` with state unchanged; bonus never exceeds 0.05 cap.

## GRH-06 (Medium) — Disease-factor reads disagree; beneficial counters split
- **Evidence:** `manage_greenhouse status` uses `greenhouseDiseaseFactorForDay` (weather-blended); `engine/observe-views.ts` field block uses bare `greenhouseDiseaseFactor` (stored humidity); settlement uses `greenhouseSettlementDiseaseFactor` (blend + degree-hours). Greenhouse `beneficials` increments climate counter + paid release; standalone `release_beneficials` only the latter.
- **Fix:** Publish one factor (`greenhouseSettlementDiseaseFactor` or ForDay) in both read paths with a `basis` label; unify counters by having standalone `release_beneficials` on a climate field also increment `beneficialReleases` (or derive climate relief from active field releases). Symbols: `observe-views.ts` greenhouse block, `tools/registry/greenhouse.ts#status`, `engine/beneficials.ts#releaseBeneficials`, `greenhouse-climate.ts#releaseGreenhouseBeneficials`.
- **Proposed regression (positive):** status tool, field status, and settlement quality factor agree (within published rounding) for vent/heat/closed on same seed/day.
- **Proposed regression (negative):** release via standalone tool on climate field changes disease factor identically to greenhouse action; incompatible/no-crop releases still reject pre-charge.

## GRH-07 (Low) — Doc map drift + alert enabling tools
- **Evidence:** `lat.md/agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, `navigation.md` named by prompts do not exist under `lat.md/` (glob). `greenhouseAlerts` humidity/scout alerts lack `enablingTool`.
- **Fix:** Restore/rename the lat map files or update prompt templates; add `enablingTool:'manage_greenhouse action=climate'` (humidity) and `action=scout` (scout-due) in `greenhouse-climate.ts#greenhouseAlerts`.
- **Proposed regression (positive):** observation tail alerts for humidity/scout carry enabling tools resolving via `enablingToolCoverageReport`.
- **Proposed regression (negative):** no alert emits an unregistered enabling-tool name (coverage report unresolved = 0 for greenhouse alerts).

## GRH-08 (Low) — Length-derived postharvest line id
- **Evidence:** `buildPostharvestLine` id = `POST-<year>-<lines.length+1>`; safe today because lines are never removed, but fragile vs the ledger-aware `nextProtectedStructureId` pattern.
- **Fix:** Use a monotonic sequence persisted on `PostharvestState` (mirroring transplants) in `engine/postharvest.ts#buildPostharvestLine`.
- **Proposed regression (positive):** build/sell/rebuild lines across years yields unique ids.
- **Proposed regression (negative):** duplicate-kind build still rejects `ALREADY_INSTALLED` before any ledger posting.
