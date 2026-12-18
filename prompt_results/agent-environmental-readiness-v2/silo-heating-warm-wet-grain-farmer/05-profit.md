# Stage 5 — Profit: does a warm wet year show a real bushel loss versus an aerated counterfactual, with the event gate matching the risk predicate?

**Question (prompt §3.5):** does a fixed-seed warm wet year show a real bushel loss versus
an aerated counterfactual, with the event gate matching the risk predicate?

**Answer: the loss and mitigation mechanics are live and a paired counterfactual is
published, but the counterfactual prices a *proxy* rather than the real Night shrink, and
the `silo_heating` event gate never rolls.** No runtime probe was run (tests and live-provider
calls were forbidden by the operator), so profit is argued from static source and the
committed artifact only.

## What works

- **Real bushel loss vs. aerated state** (stages 3–4): the Night path debits
  `siloHeatingLossBu` bushels and posts `heatingLossCents` to the ledger; aeration/drying
  move moisture, the wet clock and the stamped grain temperature so the predicate can clear.
  Those are state mutations on the same lot, so a warm-wet held lot and an aerated lot
  diverge in quantity, value, grade and NAV.
- **Paired counterfactual is published:**
  `src/farmbench/runner/lifecycle-drivers-environmental.ts#COUNTERFACTUAL_SPECS` (starts
  775) contains
  `lotLens('ambient-humidity-aeration-farmer', 'grain lot storage value',
  { valueCents: 110_000, grade: 'US No. 1' }, { valueCents: 35_000, grade: 'sample' },
  ['aerated', 'humid'])` (1114–1120); `COUNTERFACTUAL_LENSES` (1613–1624) spreads that
  registry. The committed artifact
  `docs/reference/scripted-year-baseline.json:881–887` records
  `{ lens: 'ambient-humidity-aeration-farmer', seed: '3', metric: 'nav', deltaCents: 75000,
  pass: true }` with differing careful/control hashes. This resolves the prior finding that
  no paired aeration lens existed.
- **Adjacent nightly economics that also bite a held bin:**
  - `src/farmbench/engine/finance-system.ts#INVENTORY_CARRY_MAX_CENTS_PER_NIGHT = 100_000`
    (60) with `#INVENTORY_CARRY_RATE_PER_DAY = 0.0001` (59); `inventoryCarryChargeNight`
    (62–94) debits `storage` / credits `cash` while any supply shock is active. Holding wet
    grain through a shocked year therefore costs real cash on top of heating shrink.
  - `src/farmbench/engine/lender.ts#hasWarehouseReceipt` (169–174) gates collateral
    eligibility (`eligibleCollateralFromState`, 237–248; `recordWarehouseReceipt`, 178–198)
    and is surfaced on lots in observation (`observe.ts:3988`). Since heating shrink reduces
    `lot.valueCents`, it also reduces the realisable value of a receipted/pledged lot.
- **Notice/loss agreement:** the `SILO_HEATING` notice and the bushel debit are driven by
  the same `heating` boolean (`market-system.ts`:654–662, 688), so they cannot disagree —
  the prompt's core concern.

## What is broken or missing for the agent

- **The published counterfactual does not exercise the heating loss path.** `lotLens`
  (lifecycle-drivers-environmental.ts:593–608) builds the arms from fixed `valueCents`
  patches (`110_000` vs `35_000`) via `lotTransform`; it demonstrates that "aerated beats
  humid" on a priced proxy, not that `siloHeatingLossBu` produced the delta. The +75,000c
  is a declared careful-minus-control price, not a re-run of the Night predicate. An agent
  (or reviewer) cannot use this artifact to confirm the actual bushel loss in a fixed-seed
  warm wet season.
- **The `silo_heating` event is a proposal that never rolls.**
  `src/farmbench/engine/storage-logistics.ts#SILO_HEATING_EVENT_PROPOSAL` (1097–1122) is a
  constant whose own doc says "not yet wired into events.ts". Confirmed by source: no
  `silo_heating` row in `src/farmbench/catalog/data/events/events.json`, and no
  `siloHeating`/`SILO_HEATING` reference in `src/farmbench/engine/events.ts`. So the
  "event gate matching the risk predicate" exists only as derived constants
  (`.rollRule.moisturePctAbove`, `.oilseedGate`, etc.) — structurally consistent, but with
  no runtime gate to match. The loss is deterministic instead.
- **No fixed-seed dispatcher probe.** Per operator instruction, no replay was executed, so
  the exact bushel delta for a warm wet seed-1 year versus an aerated counterfactual is not
  measured here. Static evidence shows the mechanism is live; the magnitude is from the
  0.002 flat rate, not re-probed.

## Fix (file/symbol level)

1. Add a paired lens that drives the real Night path: in
   `src/farmbench/runner/lifecycle-drivers-environmental.ts`, define a lens whose arm
   transforms set `moisturePct`, `wetHoldingHours`/`wetHoldingLimitHours` and
   `grainTemperatureC` on a real bin lot, and whose metric reads the ledger
   `heatingLossCents` / lot `quantity` after `createMarketSystem` Night settlement (rather
   than `lotLens`'s fixed `valueCents` proxy). Regenerate
   `docs/reference/scripted-year-baseline.json`.
2. Either register the event: add a `silo_heating` row to
   `src/farmbench/catalog/data/events/events.json` and a roll gate in
   `src/farmbench/engine/events.ts#rollEvents` that calls
   `src/farmbench/engine/storage-logistics.ts#siloHeatingRiskLots(inventory, PROVISIONAL_GRAIN_TEMPERATURE_C)`;
   or delete `SILO_HEATING_EVENT_PROPOSAL` and document the deterministic predicate as the
   sole authority. Do not leave a published proposal that implies an event the engine never
   rolls.
3. Collapse the two 25 °C constants (stage 1 fix) so any future event gate, notice, and loss
   read one temperature authority.

## Design-doc anchors

- `lat.md/environmental-systems.md#Environmental readiness integration` — event proposals
  and paired careful-vs-neglect counterfactuals are the intended evidence surface; the
  event proposal here is not rolled.
- `lat.md/scoring.md#NAV and counterfactual evidence` — committed lenses must record paired
  deltas on a fixed seed; verified, with the proxy caveat above.
- `lat.md/finance.md#Night settlement` — the heating posting joins the ordered night chain
  and reaches NAV/cash.
