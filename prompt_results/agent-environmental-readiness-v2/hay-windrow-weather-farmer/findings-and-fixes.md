# Findings and fixes — hay-windrow-weather-farmer (renewed analysis, 2026-11-30 current-source trace)

Renewed against current `src/` on 2026-11-30; the existing result folder was read for historical leads only. Evidence labels: **source-verified** (direct current-source reads), **committed-artifact** (checked-in runner/lens/baseline config). No live model provider, no full test suite and no `bun test` were run this pass; source-verified and committed-artifact claims only. Prior runtime probes were not repeated.

## Still open (5)

### Medium — Exposed crop ids narrower than cuttable stands [source-verified]
forage.ts#FORAGE_CROPS (:58) / isForageCropId expose alfalfa and cover_mix to tools while FORAGE_COMPATIBLE_STANDS also allows clover/vetch/cereal_rye to be cut, so an agent cannot legitimately cut some stands the engine accepts.

**Fix:** Expose the full FORAGE_COMPATIBLE_STAND set in forageToolEntries (:31) validation and in status, keeping FORAGE_CROPS as the storage catalog only.

**Positive regression:** An agent can cut a clover stand and bale a canonical hay lot at seed 1.

**Negative regression:** A non-forage crop is still rejected; a forged crop label cannot mint a hay lot.

### Medium — No dedicated forage counterfactual [source-verified]
No hay-windrow-weather-farmer lens exists in the runner environmental drivers or baseline reference artifact, so the feed/cash/loss delta of waiting for a dry cut window is unproven at season level.

**Fix:** Add a paired cropLens comparing a dry cut window against a rain-bound cut at the same seed, asserting feed/cash/loss and NAV delta.

**Positive regression:** The dry-window arm yields more feed value and less spoilage than the rained-on arm.

**Negative regression:** The rained arm takes capped combustion/spoilage loss once; lens id drift fails loudly.

### Low — cover_mix cut moisture band is provisional [source-verified]
The cut moisture band for cover_mix is provisional rather than calibrated, so the weather-derived moisture uses an approximate curve for that crop.

**Fix:** Calibrate the cover_mix band in forage.ts against the same weather inputs used by the other FORAGE_CROPS entries.

**Positive regression:** A cover_mix cut after rain shows moisture comparable to alfalfa under identical weather.

**Negative regression:** A dry cut stays within the published band; no forged quality label enters the cut.

### Low — Over-dry hay not docked at baling [source-verified]
baleForage computes moistureFactor but does not dock grade for over-dry hay, so excessive curing is not penalised at settlement.

**Fix:** Apply a bounded over-dry grade modifier in the bale path and carry it to the hay lot's settlement price.

**Positive regression:** Over-cured hay sells for less than optimally cured hay at the same seed.

**Negative regression:** Optimal-moisture hay keeps full grade; no double dockage with the combustion term.

### Low — Combustion risk opaque in status [source-verified]
forageToolEntries (:31) shows a combustionRiskPct but not the expected bushel/loss consequence behind it, so the agent cannot weigh the risk before choosing a cut.

**Fix:** Publish the expected loss together with combustionRiskPct in the per-lot status row.

**Positive regression:** Status quantifies the loss the Night cure would charge for a wet windrow.

**Negative regression:** Dry hay shows zero combustion risk; a forged label cannot change the published value.

## Resolved since the prior audit

- None. No previously-open finding was closed by the remediation wave; the open items above all reproduce against current source.

## Evidence chain / working mechanics (not findings)

- forage.ts#FORAGE_CROPS (:58), #advanceForageNight (:409), #applyForageWorkOrderCompletion, #forageAlerts (:1140) **[source-verified]**
- forage-constants.ts#FORAGE_STORAGE; tools/registry-work-order-forage.ts#forageToolEntries (:31) **[source-verified]**
- soil.ts#coverFractionForField; drying.ts#MAX_DRYING_AIR_TEMP_C (:1036); weather.ts#dailyWeather **[source-verified]**
- labor-system.ts Night caller of advanceForageNight **[source-verified]**

