# Stage 7 — Profit

Does a fixed-seed 365-day year reward correct frost chaining and punish missed
arming, or is the whole chain cosmetic?

## What works

- Frost can kill a stand (stand value → ~0), protection costs real cash and can
  raise survival, and structures cost capital but buffer and boost yield. So
  the chain has real economic levers across seeds.

## What is broken or missing for an AI agent

- **The signal the agent acts on (regional forecast/gate) is not the quantity
  that kills (field-local frost).** Correct decisions can be punished and wrong
  ones rewarded, which is the opposite of a skill test.
- **Protection payoff is opaque.** The capped survival factor plus the hidden
  +3 °C buffer make it hard for an agent to compute whether 18,000 c is worth it.
- **Arming resolves on regional weather**, so paying for protection in a frost
  pocket may under-deliver while paying in a sheltered field over-delivers.
- **No attribution.** There is no per-night loss/benefit record tying arming
  decisions to NAV, so a fixed-seed comparison cannot show whether chaining
  helped.

## Fix

1. Unify the frost-temperature authority so decisions and outcomes agree.
2. Publish a single, computable benefit model for protection.
3. Add a per-night frost record (forecast, actual, armed?, survive factor, cost,
   realised stand effect) so profit can be attributed and learned.

## Verdict

Frost-chain readiness is **wired but incoherent at the decision boundary**: each
link exists and mutates state, but the agent cannot trust that the gate it passes
is the frost that will hit it, nor compute the value of arming. It is playable,
not yet a fair skill test.
