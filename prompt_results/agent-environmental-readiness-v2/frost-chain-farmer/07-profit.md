# 07 — Profit

## Scope

Does a fixed-seed 365-day year reward correct frost chaining and punish missed
arming, or is the whole chain cosmetic?

## What works (`runtime-probed`)

- The chain is connected to money: the planting gate's `failedStandRisk` lowers
  the population factor (`crop-completion.ts:947-955`), the harvest gate applies
  `frostFactor = 1 - 0.4` to lot price (`crop-completion-harvest.ts:1385-1459`),
  and the kill gate zeroes the stand's quality (`cumulativeQuality ≤ 0.02`) and
  therefore the harvested quantity.
- Arming costs a real 18,000 cents per arm per night (P7), so the decision is
  priced.
- On seed 1 there are 152 days at `tMinC <= 3 °C` in year 0, and days 246-365
  are cold (e.g. day 276 `-6.8 °C`). A late-planted tender stand still exposed
  after day 245 will be frost-killed.

## What is broken or missing for an AI agent

1. **The matching lens counterfactual is not a frost chain (FR-07-adjacent).**
   `runLensCounterfactual('frost-chain-farmer', '1')` returns
   `careful 22050959, control 22050959, delta 0, pass false` (P10); a 30-day
   horizon is also `delta 0`. The spec is
   `cropLens('frost-chain-farmer', 'growing crops yield', 160, 55, ...)`
   (`lifecycle-drivers-environmental.ts:860`), a pure state patch of
   `yieldPotentialPerAcre` on the opening state with an empty frost truth. It
   does not arm, gate, kill or settle a frost event. So the benchmark's own
   frost counterfactual cannot demonstrate a profit consequence.
2. **Seed 1 year 0 has no frost event.** The seeded event roll
   (`createEventSystem`, annual_probability 0.18) produces 0 `frost` events in
   year 0 (P10). The only frost pressure is the daily temperature, which falls
   below corn's +2 °C threshold only before day 58 and after day 245. A
   correctly timed spring crop is inside the frost-free window (days 58-245), so
   the year does not exercise the frost event path at all.
3. **The arming chain cannot change the outcome (FR-01).** Because the kill gate
   resolves on the morning tick and the arm only at night (P3), paying for an arm
   cannot prevent a frost kill. The only lever left is the tiny structural
   buffer or planting/harvest timing. The "correct frost chaining" reward is
   therefore not realisable on the one cold day an agent faces.
4. **The harvest gate is booking-time only (FR-05).** A delayed harvest booked on
   a warm day pays no frost price penalty.
5. **Soybean is outside the chain (FR-02).** The most common alternative row
   crop bypasses every gate, so the "punish missed arming" side is absent for it.

## Verdict

**Fail.** The chain has real, priced consequences in the mechanics, but the
fixed-seed year cannot show a reward for correct chaining: the counterfactual lens
is a zero-delta yield proxy, seed 1 year 0 rolls no frost event, and the arming
mechanic cannot rescue the stand it is bought for.

## What would make the profit test pass

- Fix FR-01 (phase-gate the frost kill) so an armed night genuinely changes the
  outcome.
- Add a real frost counterfactual (seed a cold night on a standing tender crop,
  arm one arm and leave the other unarmed) and assert a positive NAV delta.
- Force at least one frost event in the scored seed, or score a seed where a
  tender crop is standing on a frost day.
