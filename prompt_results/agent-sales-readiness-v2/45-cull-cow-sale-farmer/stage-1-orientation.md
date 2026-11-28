# Stage 1 — Orientation

`buildObservation` can publish a cull quote with the correct encouraging tool, but the seed-1 opening state does not produce a cull slice and the gate result is not published.

**What works `[SV]`.** `buildSalesObservationSlices` in `src/farmbench/engine/observe-views.ts:850-882` maps every herd through `cullClassForHerd`, filters out `prime`, and for remaining culls publishes `herdId`, `speciesId`, `head`, `cullClass`, `monthsLate`, `reason`, `readQuoteCentsPerHead` and `enablingTool: 'manage_livestock action:sell'`. The quote is computed from the same two engine helpers settlement uses (`defaultCullPriceCentsPerHead` at `:857`, `cullPriceCurve` at `:866`). This closes the stale v2 finding that the observation quote used a different formula and pointed at `send_to_processing`. The disposal slice at `:885-916` publishes death day, deadline hours, disposed flag and days since death.

**What is broken `[RP]`.** With `seed:'1'` the only herd is `H-001` (`layer`, 60 head) and `cullClassForHerd` classifies it `prime`, so `sales.culls` is absent. The observed seed-1 `sales` slice contains only `energyExport`. An agent cannot see a cull opportunity on day 1 without first creating a cull-eligible herd state; the quote path is correct but unreachable from the opening observation.

**Gap `[SV]`.** The cull slice does not publish `gateCode`, `daysRemaining` or withdrawal ticks even though `livestockSaleGate` computes them (`engine/livestock-sale-gate.ts:274-397`). A standstill-blocked animal is quoted as if sellable until the sale call is made.

**Fix.** Add prime culls with `quoteCentsPerHead` (the animal is sellable, just not discounted), and include `gateCode`/`daysRemaining` from `liveHeadSaleGateBlock` in each row. Publish a `disposal` enabling tool of `husbandry_task task:dispose` (see prompt 47).
