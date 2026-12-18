# Stage 7 - Profit

Lens: does a fixed-seed 365-day year reward cold-chain management and punish
heat-driven dumps, or is it cosmetic?

## Assessment (static; no run executed)

- The cold chain is economically real through the paths verified in stages
  2-6: hot days cut milk production through the graded tank share, a full dump
  destroys the held bucket, cooler service and emergency cooling cost cash,
  and SCC/grade move the milk price. The agent's edge - anticipate a hot day,
  service or cool the tank before the Night dump, keep the lot saleable - is
  supported by real state changes.
- The edge is distorted in three ways:
  1. **Un-clearable failure event** (M1): a paid service cannot end the event,
     so mitigation cannot pay off inside the failure window.
  2. **Broken loss accounting** (H1, H2): the night-emergency path can book a
     fabricated one-unit loss per herd, wipe all dairy herds' milk and consume
     the reserve bond without a wage posting, so the marginal calculus the
     agent sees is wrong in both directions.
  3. **Averaged-away tank truth** (M3): with more than one dairy herd, a warm
     tank can be sold as safe, and the observation shows one farm-wide
     temperature for every herd.
- The committed reference year gives no evidence about this edge: all three
  seeds are unprofitable on a generic scripted farm year
  (`docs/reference/scripted-year-baseline.json`: seed 1 -23,045,970 c; seed 2
  -27,508,202 c; seed 3 -16,597,981 c) - committed-artifact, not a cold-chain
  measurement.
- The two counterfactual lanes that are supposed to price the mechanic do not
  exercise it: `heat-milk-cold-chain-farmer` is a lot-value proxy whose
  committed delta is exactly the 80,000 c lot-value difference, and
  `18-milk-components-scc-farmer` settles a corn lot because `saleLens`
  overwrites the milk lot (`lifecycle-drivers-environmental.ts` lines
  372-391, 668-716, 910-917). Their `pass: true` rows prove nothing about the
  cold chain.

## Assessment of the edge

The chain is live and consequential, but the reward signal around a cooler
failure is not trustworthy yet. Making the dump single-booked, the failure
event resolvable by paid action and the per-herd tank truth authoritative
would turn cold-chain management into a real decision. No runtime probe was
run in this audit.
