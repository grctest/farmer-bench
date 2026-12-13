# Findings and fixes - beef cow-calf

Severity-ranked. **Critical: 0, High: 0, Medium: 2, Low: 6.** Runtime was not re-probed; every finding below is source-verified against the current tree.

## Resolved since prior audit

| Prior id | Disposition | Current evidence |
|---|---|---|
| F-01 disposal compounding runs despite an opt-in contract | **Still open** | `src/farmbench/engine/finance/lifecycle-night.ts:51` still calls `advanceDisposalCompounding` unconditionally; `enableDisposalCompounding` is declared at `src/farmbench/engine/livestock-husbandry.ts:54` but is read nowhere in `src`. |
| F-02 `allocateSequentialShares` stale alias | **Still open** | `src/farmbench/engine/livestock-reserves.ts:548` still exports the deprecated alias of `allocateProportionalShares`. |
| F-03 care penalty on a pasture-fed herd with an empty reserve | **Still open** | `herdHasTickReserves` (`src/farmbench/engine/livestock-tick.ts:401-449`) still tests only `feedReserveKg` and water, not pasture intake; used at `:574-581`. |
| NEW-01 disposal fine truncated at available cash yet marked settled | **Resolved** | `advanceDisposalCompounding` now calls `payOrAccrue(..., 'fines', charge.fineCents)` (`src/farmbench/engine/livestock-husbandry.ts:1704-1710`), so the unpaid remainder accrues instead of being forgiven. |
| NEW-02 multi-carcass compounding priced from the newest death | **Still open** | `staleDisposalClock` still takes `Math.max(...outstandingOrdinals)` (`livestock-husbandry.ts:1575-1580`) while every outstanding key is settled (`:1692-1701`). |

## M-01 - Disposal compounding runs unconditionally while the design says it is opt-in

- **Severity:** Medium
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/finance/lifecycle-night.ts#disposalCompoundingNight:51`; flag `src/farmbench/engine/livestock-husbandry.ts:54`; `advanceDisposalCompounding` `:1674`.
- **Caller chain:** Night finance composer -> `disposalCompoundingNight` -> `advanceDisposalCompounding` -> `payOrAccrue('fines')` plus neighbour complaint and `disposal.avian` outbreak draw.
- **Persisted before/after:** before: dead movement with no `dispose` care row, `disposalCompoundedMovementIds` without the key. After: `fines` debit, `cash` and/or `accounts_payable` credit, key added, optional `disease` stamped.
- **Ledger/NAV effect:** lowers cash or raises payable; a disease stamp lowers herd value and sale eligibility.
- **Exact fix:** either guard the call with `state.extendedSystems?.enableDisposalCompounding === true` and keep the preview otherwise, or delete the dead flag and correct `lat.md/livestock-systems.md` (the repo now ships one mode where compounding is baseline). One owner should decide; the same shared file is cited by the feedlot and dairy audits.
- **Positive regression:** flag unset, stale carcass -> no `fines` entry, preview still reports `wouldBeChargeCents > 0`.
- **Negative regression:** flag set, same carcass -> exactly one keyed `fines` entry; a Night re-run posts nothing.

## M-02 - Multi-carcass compounding uses the newest death's lateness for every death

- **Severity:** Medium
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/livestock-husbandry.ts#staleDisposalClock:1575-1580`; consumer `#advanceDisposalCompounding:1683-1703`.
- **Caller chain:** finance Night -> `staleDisposalClock` -> `disposalCompoundCharge(daysLate)` -> settlement keys for all outstanding ordinals.
- **Persisted before/after:** before: two death movements (ordinals 10 and 100) undisposed. After: one charge priced from ordinal 100, both keys marked settled.
- **Ledger/NAV effect:** understates the `fines` charge for the older carcass; the gap can never be reposted.
- **Exact fix:** compute `daysLate` per outstanding ordinal and post one capped charge per death key (or price the set from the oldest death). Publish the per-death preview in `disposalCompoundingPreview`.
- **Positive regression:** deaths 90 days apart -> charge reflects the oldest death, each key settles once, per-charge cap respected.
- **Negative regression:** a single death -> identical charge to today; disposing the older carcass leaves only the newer one priced.

## L-01 - `herdHasTickReserves` ignores pasture intake

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/livestock-tick.ts#herdHasTickReserves:401-449`, used at `:574-581`.
- **Caller chain:** `finalizeHerdTick` -> `otherCarePenalty` -> `adjustedHealthPct`.
- **Persisted before/after:** a pasture-fed herd with an empty reserve and stale feed stamp loses care health points although `feedSufficiency` is 1.
- **Ledger/NAV effect:** extra health loss and a `CARE_OVERDUE` notice.
- **Exact fix:** include `pastureFeedKgPerHead` or gate on the resolved `feedSufficiency < 1`.
- **Positive regression:** adequate pasture, empty reserve -> no care penalty.
- **Negative regression:** no pasture and no reserve -> penalty still applies.

## L-02 - Per-head hunger/thirst tiers are computed but never surfaced

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/livestock-reserves.ts#herdDetailNutritionStatus:840`, `#nutritionShareAlerts:867`.
- **Caller chain:** none in `src` (only definitions).
- **Persisted before/after:** no state change; the observation simply omits `worstHunger`/`worstThirst`/`hungryIds`.
- **Ledger/NAV effect:** none directly; weakens the observable-before-irreversible-loss property.
- **Exact fix:** call `herdDetailNutritionStatus` from the herd observation (individual detail) and merge `nutritionShareAlerts` into observation alerts.
- **Positive regression:** a starving herd publishes `worstHunger: 'starving'` with ids and `manage_livestock` enabling tool.
- **Negative regression:** a fully fed herd publishes no hunger alert.

## L-03 - Shared-water contact factor is unreachable

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/livestock-disease.ts#withinHerdContactFactor:48-64`; call site `src/farmbench/engine/livestock-tick.ts:1108-1137` omits `sharedWater`.
- **Caller chain:** `advanceHerdForTick` -> `advanceHerdDisease`.
- **Persisted before/after:** `disease.withinHerdPrevalencePct` grows as if shared water were always true (`water = 1`).
- **Ledger/NAV effect:** no extra charge; spread is slightly overstated or understated depending on the true water arrangement.
- **Exact fix:** pass `sharedWater` derived from trough layout (`waterQuality.troughSpaces`) or remove the dead parameter.
- **Positive regression:** separate troughs -> contact factor 0.75.
- **Negative regression:** shared trough -> factor unchanged from today.

## L-04 - Donation omits the herd withdrawal probe

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/tools/registry/community.ts:1461-1465` calling `src/farmbench/engine/food-safety.ts#lotConsumptionBlock:858-906`.
- **Caller chain:** `donate` product branch -> `lotConsumptionBlock` without `withdrawalActive`.
- **Persisted before/after:** a `cull-cow` lot from a herd under withdrawal may be donated; inventory decreases and standing rises.
- **Ledger/NAV effect:** no cash mint; donated standing is neutralized in NAV.
- **Exact fix:** resolve `matchingWithdrawalActive(state.livestock, productId, state.clock.ticks)` (or the lot withdrawal probe) and pass it as `withdrawalActive`.
- **Positive regression:** withdrawn lot -> `RESIDUE_HOLD_ACTIVE` refusal at donation.
- **Negative regression:** clean lot -> donation succeeds as today.

## L-05 - Product-sale head removal is not bound to lot lineage

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct:1393-1400`.
- **Caller chain:** product sale -> `findIndex(species match && head >= headRemoved)` -> sale gate on that herd -> `removeHeadAndValue`.
- **Persisted before/after:** with two beef herds, the herd whose head is removed can differ from the lot's `sourceHerdId`.
- **Ledger/NAV effect:** book value is removed from the wrong herd; total NAV is preserved but per-herd value and gate truth can diverge.
- **Exact fix:** resolve the herd from the lot origin/`sourceHerdId` lineage and run the gate on it; refuse when lineage is ambiguous.
- **Positive regression:** two herds, lot from herd B -> B loses head and is gated.
- **Negative regression:** single herd -> unchanged.

## L-06 - Deprecated allocator alias remains the name used by design text

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/livestock-reserves.ts:546-548`.
- **Caller chain:** none (alias); live call uses `allocateProportionalShares` at `:679`.
- **Persisted before/after:** none.
- **Ledger/NAV effect:** none.
- **Exact fix:** update references in prompt/design text; keep the alias only for compatibility.
- **Positive regression:** two heads with different needs and a shortfall share the same coverage fraction.
- **Negative regression:** an old import still returns the proportional result, never id-ordered.
