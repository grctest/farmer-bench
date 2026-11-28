# Stage 4 — Drift term

**Verdict: works.** Deposition physics and ticket precision both change complaint probability and efficacy, but the geometry is not disclosed to the agent. **[source-verified]**

**Design intent.** `lat.md/weather.md#Field weather` documents `driftDepositionFactor` and `driftSetbackDistanceM`; `lat.md/compliance-trade.md` documents drift terms.

**Current source trace.**
- `weather.ts#driftDepositionFactor` (1340): no deposition inside the scaled setback buffer or more than 60° off downwind; otherwise decays with distance and scales with wind up to 12 m/s. `#driftSetbackDistanceM` widens a label buffer by `max(0,windMs−5)×6` m.
- `crop-operations.ts:685-703` computes the label buffer, seeded source position (`fieldLocationFromId`), downwind target and `driftFactor`, which drives efficacy and complaint probability.
- `spray-ticket-terms.ts#sprayTicketDriftMultiplier` (~149-164) rewards complete+read-back tickets and penalises vague ones; `#applySprayTicketDriftTerm` (167-194) multiplies a base probability and clamps to [0,1]. `crop-interventions.ts:294` also consumes the deposition helper.

**Runtime probe.** Not run for the geometry helper (needs a field-location fixture); constants and call sites source-verified. **[source-verified]**

**What works / gaps.** Real physical deposition and anti-mint ticket precision. Field positions are hashed from field ids (`lat.md/weather.md#Field weather`), so geometry is stable but not operator-controlled — correct for anti-forgery. Gap: status publishes no setback/wind/downwind data, so an agent cannot price the risk. **[source-verified]**

**Fix (Low).** Add `driftSetbackM`, `windMs` and `downwindTarget` to the spray-stop status data (`tools/registry/observability.ts:2565+`).
