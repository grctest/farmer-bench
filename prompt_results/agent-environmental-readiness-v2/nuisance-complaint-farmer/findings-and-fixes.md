# Findings and fixes — nuisance-complaint-farmer (renewed analysis, 2026-11-30 current-source trace)

Renewed against current `src/` on 2026-11-30; the existing result folder was read for historical leads only. Evidence labels: **source-verified** (direct current-source reads), **committed-artifact** (checked-in runner/lens/baseline config). No live model provider, no full test suite and no `bun test` were run this pass; source-verified and committed-artifact claims only. Prior runtime probes were not repeated.

## Still open (3)

### Low — Standing price lever is neighbour-gated only [source-verified]
communityStandingMultiplier (:136) is consulted through work-order-planning.ts#neighbour-gated spot paths, so poor standing does not change every contract or market outlet, only those tied to a specific neighbour gate.

**Fix:** Apply communityStandingMultiplier to the general spot/quote path in market-system.ts as well, not only neighbour-gated sales.

**Positive regression:** A low-standing farm receives worse terms on a normal spot sale, not just a neighbour-gated one.

**Negative regression:** High standing never lowers grade-based price floors; the multiplier is applied once per sale.

### Low — Odour/noise/trespass target the first neighbour [source-verified]
For non-drift kinds, nearestSensitiveNeighbour (:725) / the complaint event mapping resolves to the first sensitive neighbour rather than the nearest by DRIFT_KIND_MAX_DISTANCE_KM (:576), so spatial plausibility is weaker for the full taxonomy.

**Fix:** Use a per-kind distance lookup keyed by DRIFT_KIND_MAX_DISTANCE_KM and choose the nearest qualifying neighbour for every complaint kind.

**Positive regression:** A trespass complaint names the actually closest sensitive neighbour.

**Negative regression:** No complaint fires when no neighbour is within the kind's distance; a forged neighbour id is ignored.

### Low — Fixed 7-day dedup collapses repeat nuisances [source-verified]
applyCommunityComplaintEvents (:1196) dedups repeats over a fixed 7-day window, so chronic odour/runoff nuisances inside a week register as a single complaint instead of accumulating standing damage.

**Fix:** Make the dedup window kind-specific and degrade (not zero) repeat standing damage within the window.

**Positive regression:** Three odour events in five days cost more standing than one.

**Negative regression:** A legitimate repeat after the window still books a fresh complaint; no double-charge within a window.

## Resolved since the prior audit

- **Per-neighbour observation history — RESOLVED.** reputation.ts#regulatorStandingView (:434) and observe-views.ts:3504 publish standing per neighbour; the readout is live. **[source-verified]**

## Evidence chain / working mechanics (not findings)

- community.ts#COMMUNITY_COMPLAINT_KINDS (:116), #applyCommunityComplaintEvents (:1196), #recordNeighbourComplaint (:549), #adjustNeighbourStanding (:494), #communityStandingMultiplier (:136), #nearestSensitiveNeighbour (:725) **[source-verified]**
- community.ts#DRIFT_KIND_MAX_DISTANCE_KM (:576), #WATER_SETBACK_MIN_DISTANCE_M (:626), #WATER_SETBACK_NEIGHBOUR_ID (:625) **[source-verified]**
- reputation.ts#regulatorStandingView (:434); wildlife.ts#wildlifeAlerts (:749) **[source-verified]**
- works with finance/lifecycle-night.ts:24 (complaints applied at Night) **[source-verified]**

