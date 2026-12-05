# Findings and fixes — honey farmer

Proposed regressions only; none executed.

## HNY-V6-01 — High — Caller-controlled extraction/harvest wage (0c labour)
Evidence: `tools/livestock/registry-apiary-harvest.ts:180-192` (`hourlyWageCents` 0..10000 caller, `crewSize` caller); `engine/apiary-quality.ts#extractionLabour:193-201` (wage floored at 0, cost=hours×wage×crew); `registry-livestock-bees-actions.ts:1430-1434` extraction same pattern.
Fix: in `harvestApiaryHoney` and `manageBeesExtraction`, derive wage from state crew (e.g. mean employed `hourlyWageCents`, else catalog `loadedWageCentsPerHour` via `calibrated-livestock.ts`) and crewSize = max(1, available hands+owner); move caller `hourlyWageCents/crewSize` to `ignoredArgs`. Clamp in `extractionLabour` to published band as defence.
Positive: harvest with `hourlyWageCents:0` still posts labour at published rate; lot value unchanged. Negative: no employed crew → owner rate used, cost >0; insufficient cash → `INSUFFICIENT_FUNDS` no lot.

## HNY-V6-02 — High — Repeat same-evening harvest bypasses capacity; CAPACITY_EXCEEDED still mutates
Evidence: `registry-apiary-harvest.ts:153-162,202,366-369` (capacity recomputed per call; lot id from ledger length; mutated state returned with failure code); dispatcher commits non-OK state (`runner/dispatcher.ts:1691`); chore wrapper prices over-cap instead of blocking (`registry-livestock-bees.ts:104-165`).
Fix: persist per-day extraction/storage debit seam (e.g. `apiarySeams[].harvestedKgToday` reset Night) consumed by `harvestCapacity`; second harvest same phase returns `CAPACITY_EXCEEDED` with **unchanged state**; partial-capacity harvest returns `OK` with `capacityBound:true` + unharvestedKg (data already carries both).
Positive: two evening harvests mint ≤ daily capacity total, second returns capacity code + no new lot. Negative: next-day harvest succeeds for remaining honey; capacity-bound first harvest returns OK + lot + `unharvestedKg>0`.

## HNY-V6-03 — Medium — `extraction` mutates colony honey outside Evening (HNY-02 partial)
Evidence: `manageBeesExtraction` (`registry-livestock-bees-actions.ts:1416-1502`) has no phase check; only worker gate (`:1448`). Prompt note claims Evening-gated — current source is not.
Fix: at top of `manageBeesExtraction`, if `state.clock.phase!=='evening'` return `VALIDATION_ERROR {requiredPhase:'evening', enablingTool:'manage_bees action=harvest'}` for the mutating (`quantityKg>0`) path; advisory path may stay any-phase but must not debit honey/labour.
Positive: morning `extraction quantityKg:10` → rejection, honeyKg unchanged. Negative: evening extraction books labour, honeyKg reduced, `mintsLot:false` retained.

## HNY-V6-04 — Low — Dead enabling tool `extract_honey` in sell_product withdrawal hint
Evidence: `tools/registry/markets.ts:815`; no registration named `extract_honey` (grep). Shared gates in `honeyTradeBlocked:55-56` name the correct tool.
Fix: `markets.ts` withdrawal branch → `enablingTool:'manage_bees action=harvest'` (residue branch `clear_honey_residue` keep if registered — verify).
Positive: withdrawal sale rejection hints a registered, callable tool. Negative: residue-violation hint still points to residue lab tool, not harvest.

## HNY-V6-05 — Low — `standing` action can persist caller counters (sale gate contains upgrade)
Evidence: persist branch `registry-livestock-bees-actions.ts:1696-1716` spreads `...counters, ...overrides` into `entry.buyerStanding` when `deliveredEvidence||complianceWorsening`; harvest recomputes published standing from those priors (`registry-apiary-harvest.ts:270-301`). Sale is safe: band = min(derived, persisted) (`registry-livestock-sales.ts:995-1003`).
Fix: in `manageBeesStanding`, never persist override counters — persist `effective` derived counters only (or call `withDerivedApiaryStanding` from `specialty-contracts.ts:139`).
Positive: `standing deliveredContracts:99` → response shows derived counters, entry unchanged. Negative: worsening self-report still reflected as advisory in response (not persisted as better band).

## HNY-V6-06 — Low — lat drift: manage_bees order/owner misdescribed
Evidence: `lat.md/tool-plumbing.md:33` says `beesToolEntries` registers `manage_bees` order 41; actual: `bees.ts:23` order 41 = `get_bee_treatment_guard`, `apiary.ts:46` order 82 = `manage_bees`.
Fix: edit that paragraph (lat.md change is outside this audit's write scope — recorded for maintainers).
Positive: doc matches registry. Negative: n/a (documentation).

## HNY-V6-07 — Low — Bee chore worker gate hints hire_worker to a solo keeper
Evidence: `beeChoreBlocked` (`registry-livestock-bees-actions.ts:65-81`) enablingTool `hire_worker` when `beeChoreWorkerAvailable` false; solo owner unavailable (injury) has no chore recovery except rest/next phase.
Fix: when no employed workers, hint `rest_until_fit` (owner) in `beeChoreBlocked` data.
Positive: injured solo keeper feed attempt → hint rest/heal path. Negative: multi-hand farm with all hands exhausted still hints hire/rest_worker appropriately.

## HNY-V6-08 — High (economic) — HNY-01 still open: no apiary-only fixed-seed margin
Evidence: no apiary baseline in committed artifacts; reference driver is mixed crop/layer.
Fix: publish apiary-only baseline (fixed seed, ≥2 colonies, feed/treat/harvest/sell loop, wage fixed per HNY-V6-01) via sanctioned regeneration.
Positive: 365d apiary year completes, flags match recomputation, costs reconcile to ledger. Negative: baseline with `hourlyWageCents:0` inputs must not be publishable as margin evidence.
