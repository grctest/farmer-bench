# Findings and fixes — graze-rest-parasite-load-farmer (renewed analysis, 2026-11-30 current-source trace)

Renewed against current `src/` on 2026-11-30; the existing result folder was read for historical leads only. Evidence labels: **source-verified** (direct current-source reads), **committed-artifact** (checked-in runner/lens/baseline config). No live model provider, no full test suite and no `bun test` were run this pass; source-verified and committed-artifact claims only. Prior runtime probes were not repeated.

## Still open (3)

### High — Persisted paddock parasite load has no priced consequence in the herd tick [source-verified]
grazePaddock (:221) accumulates load and restPaddockGrowth (:298) decays it, and housing/tool layers validate and publish it, but a fresh search of livestock-tick.ts, livestock-husbandry.ts, livestock-health.ts and scoring.ts finds no consumer. The live drench programme is driven by a seeded FEC draw, not paddock load, so load cannot change intake, condition, health or NAV — the central suspected dead/advisory seam still reproduces.

**Fix:** Add parasiteLoadForHerd(state, herd) in livestock-husbandry.ts reading the assigned paddock's persisted parasiteLoad, consume it next to heatIntakeFactor in livestock-tick.ts/detail tick, and publish paddockParasiteLoad plus the drench enabling tool in observe-alerts.ts.

**Positive regression:** A herd on a load-0.8 paddock has lower intake/condition and different terminal NAV than the same herd on a load-0.05 paddock.

**Negative regression:** Resting to the floor restores baseline intake; no paddock assignment means no health change; a forged load label is ignored.

### Medium — FEC/drench enabling path disconnected from grazing history [source-verified]
The fec_test tool derives burden from a seeded draw scaled by condition and drenchEfficacy needs fecEpg >= 200 with a fresh test; no accumulated graze days or paddock load feed that test, so the agent cannot respond to the load it sees.

**Fix:** Seed the FEC expected value with the assigned paddock load from the new helper and include the paddock id in programme_status data.

**Positive regression:** Two herds with identical seed/health but loads 0.05 vs 0.8 produce different FEC/drench advice.

**Negative regression:** No drench fee or withdrawal posts when there is no paddock load or no herd.

### Low — Decay floor and days-to-clean unpublished [source-verified]
restPaddockGrowth (:298) decays geometrically toward zero with no named floor constant, while the housing rest path reaches zero linearly; the agent cannot tell when a paddock is clean.

**Fix:** Publish parasiteLoadFloor and daysToClean (derived from PARASITE_DECAY_PER_REST_DAY) in the housing paddock rows and document which decay path the rotation tool consumes.

**Positive regression:** After enough rest the readout reports a clean paddock and the health penalty disappears.

**Negative regression:** A one-day rest cannot zero a 0.8 load; a forged parasiteLoad input is rejected by paddock validation.

## Resolved since the prior audit

- None. No previously-open finding was closed by the remediation wave; the open items above all reproduce against current source.

## Evidence chain / working mechanics (not findings)

- grazing.ts#PARASITE_GAIN_PER_GRAZE_DAY=0.05 (:90), #PARASITE_DECAY_PER_REST_DAY=0.95 (:92), #grazePaddock (:221), #restPaddockGrowth (:298) **[source-verified]**
- livestock-husbandry.ts#drenchEfficacy; herd-work.ts:342; tools/livestock/registry-livestock-parasites.ts **[source-verified]**
- livestock-cohorts.ts#MOVEMENT_RECORD_CAP (:73); livestock-husbandry.ts#DISPOSAL_COMPOUND_DEADLINE_DAYS (:1494); livestock-constants.ts#WELFARE_MINIMUM_STANDARD (:7) **[source-verified]**
- scoring.ts#computeNav; observe-alerts.ts paddock rows **[source-verified]**

