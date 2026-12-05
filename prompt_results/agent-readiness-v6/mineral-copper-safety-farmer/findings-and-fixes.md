# 75 — Findings and fixes (ranked)

All **source-verified**; regressions proposed, not run.

## MN-01 — Medium (prompt still-open; field now exists, effect remains) — 100-head cap yields detail-tier sale outcomes; disclosure unpublished
Evidence: gate result now carries `attributionCapped/attributionCapHead` from `herd.copperAttributionCapped` (`src/farmbench/engine/livestock-sale-gate.ts:97,316-318,414-415`) and `CopperPoisoningOutcome` carries `capped+attributionCapped+attributionDisclosure` (`livestock-nutrition.ts:703-720,802-811,872-881`), but no tool/observe consumer forwards either (grep `attributionCapped|attributionDisclosure` under `tools/`: none; minerals result publishes only `capped`, `followups:767`). Divergence: herd-detail → group block all; individual ≤100 → `WITHDRAWAL_ACTIVE`; >100 → whole-herd `COHORT_MIXED_WITHDRAWAL` yet scoped sale of unstamped tail passes (`livestock-cohorts.ts:1834-1899`), although the dose was herd-wide (`quantityKg/head`, `nutrition:570-571`).
Fix: (1) when `herd.copperAttributionCapped` is true, make `livestockSaleGate` treat any animalIds subset containing unstamped animals as blocked with `attributionCapped:true` (group-withdrawal fallback for the whole flock, as the disclosure text promises); (2) forward `attributionCapped/attributionDisclosure` in minerals/feed results and gate-block payloads.
Regression (+): 150-sheep individual herd, copper dose → scoped cull of sheep #101 blocked `WITHDRAWAL_*` with `attributionCapped:true`. Regression (−): 80-sheep herd, same dose → `WITHDRAWAL_ACTIVE` all-dosed, no cap flag.

## MN-02 — Medium — Same-day copper dose can book twice across minerals/feed/Night paths
Evidence: minerals path applies poisoning+vet without checking/stamping `copperDoseStamps` (`followups:689-722`); feed path checks+stamps (`registry-livestock.ts:718-736,906-913`); Night checks stamp but doses with total reserve kg (`nutrition:932-951`, tick `1878-1888`). Minerals→feed same lot/day = two deaths/health/vet events; Night then re-doses on later days at whole-reserve quantity while reserve persists.
Fix: stamp `copperDoseStampKey(lot,year,day)` in `mineralsFollowup` on the dosed herd and short-circuit there (and in feed) when the key is present, returning the existing outcome; make Night dose quantity the persisted daily dose, not total reserve.
Regression (+): minerals dose then feed same lot/day → one vet posting, deaths once. Regression (−): same lot next day → new stamp, doses again (intended re-dose) with that day's quantity.

## MN-03 — Medium — Night hazard factor penalises copper in parallel with dose consequences
Evidence: tick hazard block applies `feedHazardHealthFactor(4)` penalty+mortality whenever feedLot is mineral-mix and reserve>0 (`livestock-tick.ts:1404-1436`), independent of dose stamp, despite the single-authority comment at `1400-1403` and `applyNightlyCopperDose` running later in the same tick (`1878-1888`).
Fix: skip the copperMismatch hazard factor when a copper dose stamp for that lot/day exists (dose consequences are the sole copper debit that night), or fold the factor into `assessCopperPoisoning` severity once.
Regression (+): stamped dose day → health/deaths equal dose-only fixture. Regression (−): unstamped mineral-mix feedLot (no dose path taken) → hazard penalty still applies.

## MN-04 — Medium — Clean mineral consumption posts no ledger entry (NAV/ledger divergence)
Evidence: clean minerals return updates inventory lots + herd only (`followups:662-667,780-806`); no `postLedgerEntry`. Copper path posts vet only. NAV inventory is lot-sum based (`scoring.ts:565-569`), so NAV falls while ledger `inventory` balance does not.
Fix: post consumption in `mineralsFollowup` for both branches: debit `minerals`/`feed` expense, credit `inventory`, for the lot value debited (skip when value 0), before `recordChainAudit`.
Regression (+): dose 10% of a lot → ledger inventory balance drops by exactly the lot value debited, cash unchanged. Regression (−): zero-value lot → no zero entry posted, dose still succeeds.

## MN-05 — Low — Fixed health gain per supplement call regardless of quantity
Evidence: `supplementMinerals` adds `+0.5` health for any positive quantity (`livestock-nutrition.ts:230-235`); handler accepts fractional kg down to any positive finite (`followups:647-657`). Bounded by direct-chore overtime after the per-phase cap (`registry-livestock.ts:321-344`) and round budget.
Fix: scale health gain by dose vs daily need (e.g. `min(0.5, quantityKg/dailyNeedKg*0.5)`) or grant it in `applyMineralTick` when cover is adequate.
Regression (+): full daily-need dose → same +0.5 as today. Regression (−): 0.001kg dose → ≤0.01 health gain, lot still debited 0.001kg.

## MN-06 — Low — Orientation: first-herd default, stale basis, mutating "assess" action
Evidence: `assess_mineral_status` defaults to `livestock[0]` when `herdId` omitted and calls flags "caller-reported" (`w3-read-tools.ts:501-504,532`); `manage_livestock action=assess_mineral_status` maps to mutating `deficienciesFollowup` (`followups:1420`).
Fix: require `herdId` (or return all herds explicitly), update basis to "state-derived flags", and rename/alias the manage action to `record_mineral_deficiencies` semantics in the description (keep alias, document mutation).
Regression (+): two herds, omitted herdId → `VALIDATION_ERROR` naming herdId. Regression (−): explicit herdId → identical payload to today minus stale basis.

## MN-07 — Low — Two `assess_copper_risk` surfaces, different payloads; unknown product reads clean
Evidence: standalone returns raw `assessCopperPoisoning` assessment (`w3-read-tools.ts:571-591`); manage action returns `assessCopperRisk` band+recommendation (`followups:1195-1211`). Both treat catalog-miss products as clean (`nutrition:549-556`), while commit only accepts the two mineral SKUs.
Fix: standalone tool delegates to `assessCopperRisk` and rejects productIds outside `FEED_COMPOSITION_CATALOG` with `VALIDATION_ERROR` listing known SKUs.
Regression (+): sheep+mineral-mix → same band both surfaces. Regression (−): productId `mineral_mix` typo → validation error, not "none".

## MN-08 — Low — Observation copper band assumes mineral-mix×total reserve; withdrawal is group-only
Evidence: alerts/projection call `assessCopperRisk({productId:'mineral-mix', quantityKg: herd.minerals.inventoryKg})` (`observe-alerts.ts:2784-2801,3079-3084`; band at `3138-3141`) although reserve SKU is unrecorded; `herdWithdrawalTicks`/status withdrawal read `herd.treatments` only (`observe-alerts.ts:2500-2510`; `foundation.ts:364-436`), missing individual copper stamps.
Fix: record reserve productId in `HerdMineralState` at supplementation and band from it (unknown → no band); compute withdrawal readout as max(group, individual-until) ticks.
Regression (+): sheep supplemented with sheep-mineral (large reserve) → copper band `none`. Regression (−): individual-tier copper stamp → observation `withdrawal.blocked:true` with ticks remaining.
