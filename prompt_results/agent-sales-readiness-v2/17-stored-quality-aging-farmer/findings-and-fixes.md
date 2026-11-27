# Findings and fixes — stored-quality-aging farmer (v2)

Re-derived from current source; every finding cites a verified file/symbol pair with a live caller chain or a committed artifact. Severities: Critical / High / Medium-High / Medium / Low / Info.

## Summary table

| ID | Severity | Finding | Stage |
|---|---|---|---|
| F-01 | **Critical** | Nightly `advanceStoredCropQuality` skips ordinary grain: no lot ever carries a grain `storageQuality` record. | 2, 3, 7 |
| F-02 | Info (works) | Drying regrade is fully wired to a live tool, cash cost and inventory write-back. | 4, 5 |
| F-03 | Medium-High | Observation omits stored days, storage-loss share and degradation preview. | 1 |
| F-04 | Medium | `grainGradeAfterDrying` regrades only `high moisture`; cannot recover storage-age loss. | 4, 7 |
| F-05 | Medium | A premium book value can mute the grade floor at settlement. | 6 |
| F-06 | Low | Profit prose drifts from the committed artifact; no storage-age counterfactual. | 8 |
| F-07 | Info | Runtime probe unavailable (`bun` absent, mount EIO); no result fabricated. | 1-8 |
| F-08 | Info (works) | Engine-grade table, ledger settlement and reputation posts are live. | 6, 8 |
| F-09 | Low | Fully spoiled lots are filtered out of inventory rather than left observable. | 2 |

## F-01 — Critical — nightly aging never reaches grain lots

- **Evidence:** `advanceStoredCropQuality` (`crop-quality.ts:410-454`) mutates only lots with `storageQuality.storability`, `storedYearIndex` and `storedDay` (early return `:414-420`); it is called nightly at `agronomy.ts:1265`. `harvestQualityOverlay` (`crop-quality.ts:321-393`) emits a `quality` record only for potato (`:330-348`), sugar beet (`:349-378`) and alfalfa (`:379-388`), returning bare `{quantityFactor,valueFactor,grade}` for all other crops (`:392`); `crop-completion.ts:1193-1195` attaches `quality.quality` only when present. Only other storageQuality writers are `forage.ts:493` and `crop-quality.ts:451` (the mutator itself).
- **Effect:** The lens's central promise — nightly storability loss regrading grain — is inert on the default `standard` ruleset. A full season of stored barley/corn/wheat never changes grade or value from aging.
- **Fix:** Emit a grain `storageQuality` record (crop-specific storability band + `storedYearIndex`/`storedDay`) at bin entry/harvest so the existing nightly mutator and ladder become reachable; add a unit test that ages a grain lot 120 days and asserts the grade and `valueCents` drop. [[lat.md/crops#Crop quality and rotation memory]]

## F-02 — Info (works) — verified drying-to-inventory chain

- **Evidence:** `manage_storage#dry_batch` (`tools/registry/storage.ts:395`) → `dryGrainLot` (`drying.ts:331-373`, regrade at `:364`) → `grainGradeAfterDrying` (`crop-quality.ts:834-843`) → regrade applied at `storage.ts:448-451` → balanced `storage`/`cash` posting at `:483-502` → `state.inventory` write at `:503-514`. `aerateGrainLot` (`drying.ts:866-940`) independently applies the same helper and reprices by `gradeValueRetention` (`:936-940`).
- **Effect:** Drying is a real state mutation with a real cash cost and a payable-grade effect, not a notice-only tool.
- **Fix:** None required. [[lat.md/marketing-channels#Elevator and freight]]

## F-03 — Medium-High — no degradation observation

- **Evidence:** `StorageObservation` (`observe.ts:330-355`) / `grainStorageView` (`observe-views.ts:255-290`) expose structure capacity, per-lot grade and moisture but no `storageLossPct`, `storedDay`/`storedYearIndex` or `storability`. `saleableLots` (`observe-views.ts:315-370`) exposes moisture and `wetHoldingHours` but no storage-age projection. `profit-opportunities.ts:60-61` only advertises a root-crop storage opportunity.
- **Effect:** Even if F-01 is fixed, an agent cannot see the clock it is supposed to manage or plan a sell/dry decision around a projected regrade.
- **Fix:** Add the missing fields plus `projectedGradeAfterNDays` and a grain storage-timing opportunity with an `enablingTool`. [[lat.md/tool-catalog#Observation and memory]]

## F-04 — Medium — drying cannot recover storage-age loss

- **Evidence:** `grainGradeAfterDrying` (`crop-quality.ts:834-843`) returns early for any grade other than `high moisture`; storage-aged grades (US No. 2/3, sample, malting) are untouched. The drying tool's heat branch overwrites grade with `heat_damaged` (`storage.ts:466`), which is not in `GRADE_DISCOUNTS` (`market-sale-paths.ts:22-37`) and falls to `DEFAULT_GRADE_DISCOUNT = 0.05` (`:39`).
- **Effect:** "Reconditioning recovers price" only works for wet grain, not for age-downgraded grain — the persona's second core lever is narrower than the docs imply.
- **Fix:** Add a storage-age recovery rule keyed on bringing moisture into the safe band and publish `heat_damaged` in the canonical grade table. [[lat.md/crops#Crop quality and rotation memory]]

## F-05 — Medium — premium book value mutes the grade floor

- **Evidence:** `settledLotPriceCents` (`market-sale-paths.ts:141-169`) computes `premiumSignalled` from `explicitPerUnit > marketPrice`, factor/index > 1 or an undiscounted explicit grade, then returns `Math.max(settledValue, gradeAdjustedMarketPriceCents)` (`:160-167`). `valueCentsPerUnit`/`settledValueFactor`/`qualityIndex` do not exist on `InventoryLotState` (`state/storage-state.ts:27-48`), so the live route is `valueCents/quantity` (`:134`).
- **Effect:** A regraded lot whose book value stayed high can be paid above the discounted grade quote, weakening cash transmission of the regrade.
- **Fix:** Make the grade-adjusted quote a hard floor that quality premiums may exceed only through typed quality attributes, and remove the dead branches.

## F-06 — Low — stale profit prose and no counterfactual

- **Evidence:** `docs/reference/scripted-year-baseline.json` reports −470,673 / +883,993 / +1,511,275¢ for seeds 1–3; `README.md:3` and `lat.md/validity-evidence.md:11` quote −478,835 / +945,707 / +1,469,650. `mechanicScenarios` has `pulse_grain_sale` only.
- **Effect:** Agents and auditors cannot attribute full-year cash to storage timing.
- **Fix:** Regenerate prose from the artifact and commit an aging/drying counterfactual. [[lat.md/validity-evidence#Baselines]]

## F-07 — Info — runtime probe unavailable

- **Evidence:** `command -v bun` empty; `bun run farmbench run --driver scripted_farm_year --seed 1` returned `bun: command not found` (exit 127); several source reads failed with `Input/output error`. No probe output was fabricated.
- **Effect:** All findings are source/artifact-verified only.
- **Fix:** Re-run on a Bun 1.3.14 host and attach the seed-1 hash and lot grades. [[lat.md/validity#Nightly harness]]

## F-08 — Info (works) — engine-grade settlement and ledger plumbing

- **Evidence:** `GRADE_DISCOUNTS` (`market-sale-paths.ts:22-37`) is consumed by `settledLotPriceCents` at four live sale sites (`markets-tool-sell-spot.ts:398`, `logistics.ts:1064`, `market-channels.ts:573`, `markets-specialty.ts:1021`); sale handlers post balanced entries and recompute cash. `recordSaleReputation` (`reputation.ts:154`) runs after sales.
- **Effect:** Once a regrade reaches a lot, it is priced and settled through real cash/NAV/standing machinery.
- **Fix:** None required. [[lat.md/enterprise-economics#Chains and sale paths]]

## F-09 — Low — spoiled lots disappear

- **Evidence:** `advanceStoredCropQuality` returns `next.filter(lot => lot.quantity > 0)` (`crop-quality.ts:453`), so a lot that reaches 100% loss is removed entirely.
- **Effect:** The agent cannot observe a zero-value spoiled lot or reconcile inventory after a total loss.
- **Fix:** Keep zero-quantity lots with their terminal grade and `storageLossPct`, or emit a notice with the lot id. [[lat.md/crops#Crop quality and rotation memory]]

## Resolved since v1

- **v1 F-01 (documented storability path skips ordinary grain):** STILL OPEN — re-confirmed as F-01 above with current line numbers (`crop-quality.ts:321-393,410-420`; `agronomy.ts:1265`). It is not listed as resolved.
- **v1 F-02 (one-grade-per-night collapse):** FIXED. `grainGradeAfterStorageDays` (`crop-quality.ts:845-858`) now uses 60/120/240-day thresholds and leaves unknown grades unchanged; pinned by `tests/unit/engine/v3-w1c-fixes.test.ts:390-392`.
- **v1 F-03 ("no grade observation" half):** FIXED. `StorageObservation.lots` publishes `grade` and `moisturePct` (`observe.ts:330-355`, `observe-views.ts:255-290`). The missing stored-days/loss/projection half remains F-03.
- **v1 F-04 (drying regrade unwired):** FIXED. `manage_storage#dry_batch` writes the regraded lot to inventory and posts cash (`storage.ts:395-514`), with `grainGradeAfterDrying` live at `:448-451`. The wet-only scope remains F-04.
- **v1 F-07 (seed-1 artifact/quality-year driver crash):** FIXED. `docs/reference/scripted-year-baseline.json` records seed 1 `outcome: "completed"` with verified `profitable: false`, replacing the earlier canonical-JSON crash.

## Recommended fix order

1. F-01 — write grain storage records so nightly aging actually reaches sellable grain.
2. F-03 — expose stored days, loss share and projected grade in observation.
3. F-04 — let drying recover one storage-age step and publish `heat_damaged` in the grade table.
4. F-05 — make the graded quote authoritative over stale book value.
5. F-09 — keep zero-quantity spoiled lots observable.
6. F-06 — commit timing counterfactuals and refresh profit prose.
7. F-07 — re-run the fixed-seed probe on a Bun-equipped host.
