# Findings and fixes — open-air-staged-grain-exposure-farmer (renewed analysis, 2026-11-30 current-source trace)

Renewed against current `src/` on 2026-11-30; the existing result folder was read for historical leads only. Evidence labels: **source-verified** (direct current-source reads), **committed-artifact** (checked-in runner/lens/baseline config). No live model provider, no full test suite and no `bun test` were run this pass; source-verified and committed-artifact claims only. Prior runtime probes were not repeated.

## Still open (3)

### High — Cover/vermin multipliers have no staged-lot state to read [source-verified]
openAirExposureLossBu (:232) applies OPEN_AIR_UNCOVERED_MULTIPLIER (:190) and OPEN_AIR_VERMIN_MULTIPLIER (:192), but no persisted staged-lot cover/vermin field or covering tool exists, so the multipliers are computed from constants rather than from a state the agent can change — the exposure decision cannot be acted on.

**Fix:** Add a persisted cover flag on staged lots with an exposed covering/uncovering tool, and have openAirExposureLossBu read that flag (with an ignoredArgs caller label) before applying the multipliers.

**Positive regression:** A covered staged lot takes only the baseline loss while an uncovered lot takes the 1.5x/1.4x loss at the same seed.

**Negative regression:** A forged cover label without a tool call is ignored; promptly binned grain takes no staged exposure.

### High — No staged-lot cover state or covering tool [source-verified]
The harvest/staged readout does not carry a cover state and the public tool surface offers no covering action, so the agent cannot observe or control the condition the exposure multiplier is meant to price.

**Fix:** Publish staged-lot cover and hours in the readout and expose a covering tool with a bounded cost and idempotent state write.

**Positive regression:** After covering, the readout shows the covered state and next night's loss drops.

**Negative regression:** Covering already-covered lot is a no-op; no cost is charged on a failed cover.

### Low — No paired covered/promptly-binned counterfactual lens [source-verified]
No open-air-staged-grain-exposure-farmer lens exists in the runner drivers/baseline artifact, so the bushel advantage of covering and prompt binning is unproven.

**Fix:** Add a paired cropLens comparing uncovered overnight staging against covered/promptly-binned staging at the same seed, asserting bushel and NAV delta.

**Positive regression:** The covered arm loses fewer bushels and nets more.

**Negative regression:** The uncovered arm takes the Night loss once; lens id drift fails loudly.

## Resolved since the prior audit

- **Flat wet-bin hours / one-time Night posting / stored-lot readouts — RESOLVED.** drying.ts#WET_BIN_SPOILAGE_RATE_PER_HOUR (:273) and #grainNightShrinkLoss (:376) apply hourly spoilage; market-system.ts:445 posts it once; stored-lot readouts are live. **[source-verified]**

## Evidence chain / working mechanics (not findings)

- drying.ts#openAirExposureLossBu (:232), #OPEN_AIR_UNCOVERED_MULTIPLIER=1.5 (:190), #OPEN_AIR_VERMIN_MULTIPLIER=1.4 (:192), #WET_BIN_SPOILAGE_RATE_PER_HOUR=0.001 (:273), #grainNightShrinkLoss (:376) **[source-verified]**
- drying.ts#openAirSpoilageBu/#openAirLossBu aliases (:419-421); market-system.ts:445 **[source-verified]**
- finance-system.ts#INVENTORY_CARRY_RATE_PER_DAY (:65); lender.ts#recordWarehouseReceipt (:159) **[source-verified]**
- scoring.ts#computeNav **[source-verified]**

