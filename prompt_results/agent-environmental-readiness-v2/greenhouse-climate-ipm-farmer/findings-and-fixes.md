# Findings and fixes — greenhouse-climate-ipm-farmer (renewed analysis, 2026-11-30 current-source trace)

Renewed against current `src/` on 2026-11-30; the existing result folder was read for historical leads only. Evidence labels: **source-verified** (direct current-source reads), **committed-artifact** (checked-in runner/lens/baseline config). No live model provider, no full test suite and no `bun test` were run this pass; source-verified and committed-artifact claims only. Prior runtime probes were not repeated.

## Still open (5)

### Medium — Night climate energy silently fails open when cash is short [source-verified]
chargeGreenhouseEnergy returns state unchanged when cash is short with no notice or alert, while advanceGreenhouseNight still drifts humidity and accrues degree-hours, so a broke farm runs vent/heat/closed for free without warning.

**Fix:** Emit a GREENHOUSE_ENERGY_UNPAID notice and an alert with enablingTool when the cash guard skips the charge; keep the charge idempotent per ordinal.

**Positive regression:** A cash-short farm is warned and does not get free climate mode effects.

**Negative regression:** A funded farm pays CLIMATE_ENERGY_CENTS (:20) once per night; a forged mode cannot skip the charge.

### Medium — No paired climate/IPM counterfactual lens [source-verified]
No greenhouse-climate-ipm-farmer lens exists in the runner environmental drivers/baseline artifact, so the reward for vent + timely beneficials versus a humid/overheated structure is unproven.

**Fix:** Add a paired cropLens on crop quality/NAV comparing careful vent + beneficials against humid/overheated arms at the same seed.

**Positive regression:** The careful arm preserves higher quality/NAV than the humid arm.

**Negative regression:** The humid arm takes the disease hit once; lens id drift fails loudly.

### Low — Scouting writes a sticky count even when its charge is skipped [source-verified]
scoutGreenhouse always returns ok:true and writes stickyCount with costCents:0 when the cash guard skipped the charge, giving a free paid-style read.

**Fix:** Return INSUFFICIENT_FUNDS from scoutGreenhouse when the charge cannot be posted.

**Positive regression:** An unpaid scout produces no sticky count and no free information.

**Negative regression:** A funded scout charges once; a repeated scout respects the cooldown.

### Low — Status understates settlement disease risk and drops alert detail [source-verified]
Status publishes greenhouseDiseaseFactorForDay (:215) but omits the heat-night term from greenhouseSettlementDiseaseFactor (agronomy.ts:1266) that actually multiplies crop quality, and maps alerts to ids only.

**Fix:** Publish both diseaseFactor and settlementDiseaseFactor and return full {id,message,severity,enablingTool} alert objects.

**Positive regression:** Status factor equals the settlement factor on a heat night.

**Negative regression:** A normal-night farm sees equal factors; a forged humidity label cannot change either.

### Low — Structure prerequisite and fault risk opaque to the agent [source-verified]
enableGreenhouseClimate (:90) rejects a field without a protected structure with no enablingTool, and status shows a fault only after it lands, not the seeded per-night fault chance.

**Fix:** Add enablingTool:'build_structure' on the prerequisite result and publish a faultRiskPctPerNight status field.

**Positive regression:** The agent is told exactly how to enable a greenhouse and what fault risk it runs.

**Negative regression:** A field without a structure cannot be enabled; a forged mode argument is still rejected.

## Resolved since the prior audit

- None. No previously-open finding was closed by the remediation wave; the open items above all reproduce against current source.

## Evidence chain / working mechanics (not findings)

- greenhouse-climate.ts#enableGreenhouseClimate (:90), #setGreenhouseClimate (:148), #advanceGreenhouseNight (:313), #CLIMATE_ENERGY_CENTS (:20) **[source-verified]**
- greenhouse-climate.ts#greenhouseDiseaseFactorForDay (:215), #greenhouseSettlementDiseaseFactor (used agronomy.ts:1266) **[source-verified]**
- beneficials.ts#MIN_SUPPRESSION=0.4 (:66); pests.ts#pestAdvisoryPressure (:634); phenology.ts#solarGddModifier (:1061) **[source-verified]**
- labor-system.ts shared Night caller; tools/registry/greenhouse.ts; weather.ts#dailyWeather/#fieldWeather **[source-verified]**

