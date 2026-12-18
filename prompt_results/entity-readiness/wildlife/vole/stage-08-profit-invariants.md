# Stage 8 — Profit, invariants and repeatability

Verdict: **not verifiable economically**; **source-supported technically**. No
runtime/controlled comparison was performed, so entity profitability is explicitly
not claimed. Invariants and cross-boundary persistence are source-verified.

## Evidence matrix

| Claim | Exact source symbol / location | Evidence class | Result |
| --- | --- | --- | --- |
| Control cost posts once to the ledger and cash | `wildlife.ts#installWildlifeControl` 715–746: debit `crop_protection`, credit `cash`, `cashCents` recomputed from ledger | source-verified | Pass |
| Damage reduces the persisted yield/quality basis consumed at harvest | `agronomy.ts` 1742 → `fieldPestQuality` → `advanceFieldCrop` (1996) → `phenology.ts` 781–827 `cumulativeQuality`/`biologicalYieldPerAcre`; lot value priced through the standard sale path (no wildlife-specific outlet) | source-verified | Pass |
| Source-derived sign of the trade (per acre, `vole`, day 30) | untreated damage/day ≈ `pressure × 0.05` (pressure ≤ 1, cap 0.18); a `rodent_control` at efficacy 0.62 reduces `remaining` to 0.38 (`1-0.62`) with 0.002/day habituation over 60 days; cost 1,400¢/ac. Whether avoided quality value exceeds cost depends on the seeded pressure integral and crop price, neither runtime-confirmed | source-verified arithmetic | Direction plausible, magnitude **not verified** |
| Reported preventable loss is cap-priced, not pressure-priced | `wildlife.ts#economicThresholdForSpecies` 330–333 and `#wildlifeTreatmentDecision` 364–375 clamp at 0.18; at pressures ≥ 0.125 the clamp binds → constant 11,160¢/ac, 9,760¢/ac net benefit | source-verified | **WLD-VOL-02 (Low)** |
| No paired careful-vs-control artifact | no test/provider/dispatcher probe run; no committed `vole` counterfactual found in `docs/reference/` during this source pass | source-verified (absence) | **WLD-VOL-03 (High, evidence)** |
| Observations survive the tick | `createAgronomySystem` spreads fields; `advanceFieldCrop` returns the field with unchanged `wildlife` key; no tick code deletes `field.wildlife` (grep over `src` found no remover) | source-verified | Pass |
| Controls survive the year boundary | `controlEfficacy` uses `yearIndex*365+day` elapsed, so a 60-day `rodent_control` installed late keeps its end date into yearIndex+1; `freshWildlifeObservation` uses the same absolute-day age | source-verified | Pass |
| Cap and shape invariants run under `assertStateInvariants` | `invariants.ts#assertStateInvariants` line 141 calls `assertCropAnimalCareState`; `invariants-extra.ts` 566–595 checks caps, valid control ids, day range 1..365, and observation values in [0,1] | source-verified | Pass |
| NAV/scoring treatment | control is a consumed service debited to `crop_protection`; no wildlife asset/liability bucket exists in `scoring.ts`. Damage reaches NAV indirectly through harvested-lot value, not through a wildlife line item | source-verified | Pass (by design) |
| Second season is statically reachable | pressure re-derived from `(seed, clock, field)` each season via `rngPhaseCoordinate(yearIndex,…)`; aged observations age out and expired controls drop from the active cap set, so a fresh season can re-scout and re-install | source-verified | Pass (not runtime-probed) |

## Complete trace

- **Public tool/action and exact schema:** `install_wildlife_control`
  (`advisoryOnly` governs whether the payback gate is enforced), `scout_wildlife`,
  `get_wildlife_status`; `get_nav_breakdown` (read-only, phase `'*'`) for the
  settlement side. No wildlife-specific sale tool exists — damage reaches cash only
  through the ordinary crop sale path, so there is no second outlet with weaker gates.
- **Registration and availability predicate:** see stages 5–7; all three wildlife
  entries are single, phase-gated, provider-visible and sit in `field_work`.
- **Handler:** `registry/wildlife.ts#wildlifeToolEntries[].invoke`.
- **Engine mutation:** ledger + cash + `field.wildlife` on install; observation seam on
  scout; quality channels each night via agronomy.
- **Scheduler/Night caller:** `systems.ts#createStandardSystems` always includes
  `agronomy`; finance Night composer (`finance-system.ts#createFinanceSystem`) posts
  obligations/interest but no wildlife-specific wrapper — wildlife cost posts
  synchronously at install, so no Night settlement is owed.
- **Persisted state and invariants:** `field.wildlife`, `field.cropStand.cumulativeQuality`,
  `field.cropStand.qualityHistory[].pestQuality`, ledger postings; invariants above.
- **Observation/alert:** `get_wildlife_status` and `buildObservation` advisory slice
  disclose pressure and economics; `wildlifeAlerts` names the enabling tool.
- **Ledger/NAV settlement:** one debit/credit pair per control; harvested lot priced by
  `market-sale-paths.ts#settledLotPriceCents` with no caller price override; NAV
  follows the standard terminal/holding basis.
- **Exact source symbols:** `installWildlifeControl`, `postLedgerEntry`,
  `accountBalanceCents`, `wildlifeFieldFactor`, `fieldPestQuality`, `advanceFieldCrop`,
  `seasonQualityIndex`, `dailyQualityProduct`, `assertStateInvariants`,
  `assertCropAnimalCareState`, `computeNav`, `settledLotPriceCents`.
- **Evidence class:** **source-verified** for wiring/invariants; **not runtime-probed**
  for profit, repeatability across an executed year boundary, or NAV magnitude.
