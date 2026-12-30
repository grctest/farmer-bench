# Gate 4 — Propagating

**Verdict: Partially functional.**

The +2% legume rotation credit reaches a follower field, storage spoilage and
combustion post to the ledger, and a downgraded hay lot prices lower at every
forage outlet. Propagation into a named buyer channel and propagation of a
"stand decline" into the follower field do not exist, because neither a buyer
channel nor a stand-decline state exists.

## Trace tuple

| Slot | Evidence |
|---|---|
| Public tool / action and schema | `harvest_field` / `terminate_crop` → field history; `plant_field` on the follower; `manage_forage`; `sell_forage` |
| Registration / availability predicate | `plant_field`/`terminate_crop` phase `M/A/E`; `sell_forage` phase `M/A/E` |
| Handler | `applyHarvestFieldChanges` and `applyCoverTermination` append `fieldHistory`; `refinedRotationQualityFactor` reads it on the follower's agronomy tick |
| Engine mutation | `fields[].fieldHistory` entry `{cropId:'alfalfa', yearIndex, yieldPerAcre}`; follower `managementQuality` multiplied by `refinedRotationQualityFactor` |
| Scheduler / Night caller | `advanceFieldCrop` (`crop-completion.ts`) computes `managementQuality` from `refinedRotationQualityFactor` |
| Persisted state | `fieldHistory[]`; follower `cropStand.cumulativeQuality`; `extendedSystems.forage.lots`; `inventory[]` grade/value; `ledger` |
| Observation / alert | `fieldHistory` in field observation; `forageAlerts`; notice wall |
| Recovery action | none for a follower field (credit is passive); `sell_forage` for the lot |
| Buyer / disposal gate | `sell_forage` price; `forageLotSaleBlockReason`; `chargeUnsafeForageDisposalOnce` |
| Ledger / NAV settlement | `losses`/`inventory` spoilage; `crop_sales`/`cash` on sale; `perennialStandValueCents` in NAV |
| Exact source symbol | `rotationQualityCreditEligibleSuccessor` (`crop-quality.ts:673`), `refinedRotationQualityFactor` (`:680`), `rotationPathogenPressure` (`:1820`), `rotationWeedPressure` (`:1850`), `sale` via `settledLotPriceCents` |
| Evidence class | source-verified |

## Propagation paths

### 1. Follow-up crop rotation credit
`refinedRotationQualityFactor` multiplies by `1.02` when
`rotationQualityCreditEligibleSuccessor(cropId)` and the last history crop is
`soybean`, `alfalfa` or `cover_mix`. `rotationQualityCreditEligibleSuccessor`
only excludes `canola`. `rotationPathogenPressure` still applies a −8% ×
pressure penalty and `rotationWeedPressure` −4% × pressure. Alfalfa has
`ROTATION_INTERVAL_YEARS.alfalfa = 3` but no entry in
`ROTATION_PATHOGEN_HOST_GROUPS`, so only a repeated alfalfa is treated as a
host (`isHost` falls back to `id === cropId`), and a tight second alfalfa season
nets negative. A clean follower (corn after alfalfa) nets the +2%.

### 2. Storage → shared hay inventory → ledger
`advanceForageNight` consumes inventory and posts a balanced
`losses`/`inventory` entry for spoilage and combustion; the same quantity reaches
`availableForageKg` and `forageBudgetClosure`, so a herd's winter budget closure
prices an emergency feed purchase (`FORAGE_FEED_COVER_SHORTFALL`).

### 3. Grade → price
`baleForage` stamps the lot `grade` from `harvestQualityOverlay`. `sell_forage`
reads `effectiveGradeForLot(lot)` and passes it to `settledLotPriceCents`; the
`GRADE_DISCOUNTS` ladder (`US No. 1` 0, `US No. 2` 0.02, `sample` 0.15) then
prices all forage outlets from the same truth. Caller `grade` is echoed in
`ignoredArgs`.

## Gaps

- No buyer channel (`processor`, `feed_mill`, `coop_contract`) receives a hay
  lot, so refusal does not "reach buyers" — only the spot `sell_forage` (F-10).
- A stand-decline state does not propagate to a follower field because no
  stand-decline state exists (F-01, F-04).
- `sell_forage` prices with `cropId: lot.productId` (`'hay'`), so the
  alfalfa-specific `CONTRACT_FALLBACK_FACTOR = 0.8` never applies (F-10).
