# Findings and fixes — manure-nutrient-plan farmer (52)

Severity: Critical = core-loop blocker/corruption/crash/money mint; High = advertised capability dead/materially misleading/economically exploitable/major compliance gap; Medium = partial mechanic/hidden state/material friction; Low = localized drift. Every fix is a proposal only — no source was modified in this audit. Regressions are **proposed**, not run.

## MF-A — High — Haul freight is caller-controlled (default distance 0 ⇒ freight 0)
- Evidence (source-verified): `tools/registry/manure-storage.ts:178 distanceKm=numberArg(input,'distanceKm',0)`; `engine/manure-storage.ts:768-779` validates only finite ≥0; `engine/elevator.ts:105-118 freightCostCents(0,loads)=0`. Stage 5.
- Fix: in `manureStorageToolEntries case 'haul'|'sell'` require positive `distanceKm` (state-derived destination distance when a buyer/premises exists) and echo `distanceKmSource`; in `haulManure` reject `distanceKm<=0` for sell hauls. Exact symbols: `tools/registry/manure-storage.ts#manureStorageToolEntries`, `engine/manure-storage.ts#haulManure`.
- Regression (+): sell 10,000 kg with `distanceKm:50` → receipt `freightCents>0`, `net = revenue-freight`, ledger net once. (−): omit `distanceKm` → `VALIDATION_ERROR`, facility level/herd pool/cash unchanged.

## MF-B — High — Construction review is self-attested, permanent, and mis-pointed
- Evidence: `tools/registry/finance-filings.ts:38-76` accepts any safe-integer `yearIndex>=0`, posts no fee/evidence, returns `passed:true`; `engine/compliance.ts:531-551 constructionReviewPassed` accepts any year's marker forever; `engine/observe-alerts.ts:3346-3347` maps notices to `file_report`.
- Fix: gate `record_construction_review` on `manureManagementStatus(...).constructionPermitReviewRequired`, require current/next yearIndex only, charge/record evidence marker with AU snapshot; remap `CONSTRUCTION_REVIEW_*` → `record_construction_review` in `NOTICE_TOOL_BY_CODE`. Symbols: `finance-filings.ts#record_construction_review` handler, `engine/compliance.ts#recordConstructionReview`, `observe-alerts.ts#NOTICE_TOOL_BY_CODE`.
- Regression (+): ≥1000 AU filed farm records review for current year → Night sweep posts no construction penalty. (−): yearIndex=current+5 or below-threshold farm → rejection, applications unchanged, Night penalty still posts after 90d.

## MF-C — Medium — Filed AU capacity (design-only) diverges from effective AU used elsewhere
- Evidence: filing stores `status.animalUnitCapacity` (`tools/registry/compliance.ts:172`); initial fee uses effective-based construction quote (`:130`); Night fee/penalty/construction read `plan.filings.at(-1).animalUnitCapacity` (`engine/compliance.ts:580-589,641-643`; duplicated in `manure-storage.ts:1252-1266 mmpCadenceView`).
- Fix: persist `effectiveAnimalUnits` on the filing (keep design as separate field) and price Night from it; or recompute status in sweep. Symbols: `ManureManagementPlanFiling.animalUnitCapacity`, `sweepMmpDeadlines`, `mmpCadenceView`.
- Regression (+): herd-only 600 AU, no CFO facilities → initial fee quoted, annual fee = clamp(15×600) in year 1. (−): design 100 AU + herd 600 AU → Night penalty not based on 100 AU minimum.

## MF-D (=MF-01) — Medium — P-index/soil cadence displayed, never enforced or cleared
- Evidence: `mmpCadenceStatus` derives due flags from `initialFiledAt` only (`engine/manure-management.ts:160-188`); no writer updates last-test years; `sweepMmpDeadlines` ignores cadence flags. `get_nmp_status` separately advertises `annualRecordDeadlineEnforcement:'unconfigured'` (synthetic seam).
- Fix: add `lastPIndexYearIndex/lastSoilTestYearIndex` to plan state, stamp on annual update (or a soil-test tool), clear due flags, and either enforce in `sweepMmpDeadlines` or relabel status fields `advisory`. Symbols: `manure-management.ts#mmpCadenceStatus/#MmpCadenceStatus`, `compliance.ts#sweepMmpDeadlines`.
- Regression (+): file update in year 4 → next status `pIndexUpdateDue:false`. (−): no filing → Night posts cadence penalty/notice (if enforced) or status explicitly `advisory_only:true`.

## MF-E — Medium — Finished compost re-charged at purchased-amendment catalog price (+ windrow lost if nutrients null)
- Evidence: `applyFinishedCompost` calls `applySoilAmendment(state,fieldId,'compost',clock)` with no inventory requirement (`engine/manure-storage.ts:991`); `applySoilAmendment` cash-charges catalog×acres (`engine/soil-amendments.ts:276-300`); windrow removed even when `calculateManureNutrients` returns null (`manure-storage.ts:1063-1101`).
- Fix: pass a prepaid/zero-cash seam (e.g. `requireInventory:false, prepaid:true` or a dedicated `recordPrepaidAmendment` path), keep amendment record for uptake, remove windrow only after nutrient application succeeds. Symbols: `manure-storage.ts#applyFinishedCompost`, `soil-amendments.ts#applySoilAmendment/#recordPrepaidAmendment`.
- Regression (+): cured windrow applied with no compost inventory → cash unchanged by amendment leg, soil nutrients + amendment record present, windrow gone. (−): species with no profile → error, windrow retained, no charge.

## MF-F — Medium — Late facility registration credits entire manure backlog in one Night
- Evidence: early return without baseline update when no facilities (`engine/manure-storage.ts:563-564`); baseline maintained only with facilities (`:429-436,696`).
- Fix: in `registerManureFacility`, stamp `manureStorageLastHerdKg=herdManureKg(state)` so fill starts at registration. Symbol: `manure-storage.ts#registerManureFacility`.
- Regression (+): 100 days herd growth, then register → first Night fill ≈1 day delta. (−): register before any growth → identical to current behaviour.

## MF-G — Medium — Handler winter snow branch dead; caller snow/frozen inputs silently shadowed; AU basis inconsistent
- Evidence: derived snow 5cm (`tools/registry/manure.ts:466-469`) < 10cm threshold (`engine/manure-application.ts:256-260`); caller values validated at `manure.ts:310-394` then unused in calibrated branch without `ignoredArgs`; AU = design-only `animalUnitCapacity` (`manure.ts:324-330`).
- Fix: derive snow from weather snow depth (≥10cm when applicable) or lower handler derivation to emit the real depth; echo `snowCoverCm/groundFrozen/waterClass` in `ignoredArgs` whenever state/weather replaces them; use `effectiveAnimalUnits` for branch selection. Symbols: `manure.ts#applyManure`, `manure-application.ts#manureWinterSpreadAssessment`.
- Regression (+): liquid profile, >500 AU effective, snow≥10cm weather → `winter_rule:snow_covered_ground`, efficacy ×0.5, violation recorded. (−): caller `snowCoverCm:0` on snow weather → still flagged and `ignoredArgs` contains `snowCoverCm`.

## MF-H — Medium — Unknown `file_report report_type` returns OK with no record (MF-03 residue)
- Evidence: `tools/registry/compliance.ts:551-576` fallback; named branch returns at `:533-550` making penalty leg unreachable for known ids.
- Fix: return `VALIDATION_ERROR` listing supported report types for unknown types; delete dead fallback or wire it to a real requirement. Symbol: `compliance.ts#file_report invoke`.
- Regression (+): `report_type:'mmp'` files as today. (−): `report_type:'bogus'` → `VALIDATION_ERROR`, filings/applications unchanged.

## MF-I — Low — First compost turn interval wrong for piles built in year ≥1
- Evidence: pile sets `lastTurnDay` without `lastTurnYearIndex` (`manure-storage.ts:910`); gate `(lastTurnYearIndex ?? 0)*365+lastTurnDay` (`:941-944`).
- Fix: stamp `lastTurnYearIndex: clock.yearIndex` at build. Symbol: `buildCompostPile`.
- Regression (+): build year 2 day 100, turn day 102 → `PREREQUISITE`. (−): turn day 107 → OK.

## MF-J — Low — Status naming: `nightFillKg` is a one-night delta; duplicate registry order 19.1
- Evidence: `manure-storage.ts:135 nightFillKg=manureReconciliation(state).fillKg`; orders in `manure-storage.ts:83` and `manure.ts:765` both 19.1.
- Fix: rename/alias `lastNightFillKg` with `levelKg` already present; renumber one entry. Symbols: `manureStorageToolEntries`, `manureToolEntries`.
- Regression (+): status after a Night shows delta ≠ level and labels match. (−): none (read-only).
