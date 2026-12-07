# Stage 7 — Profit

Does a fixed-seed 365-day year reward cold-chain management and punish heat-driven
dumps through lost milk and quality, or is it cosmetic?

## What works

- Heat is consequential: passive gain from a real `tMaxC` can exceed the default 1.5 C/tick cooler capacity in midsummer, so an unmanaged tank warms and dumps. Servicing the cooler raises capacity toward the required value, so the management lever changes the outcome.
- Full dumps post a real loss, so the worst case hits profit.

## What is broken or missing

- The reward/punish signal is muted: partial dumps cost only forgone new production, the cooler-failure event cannot be ended so a bad event bleeds milk regardless of spend, and the status readout is binary. An agent can pay for service_cooler and still see the tank dump.
- If the cooling action cannot resolve the failure, the marginal value of mitigation spend is near zero during the event, which undermines the intended "cold-chain management pays" story.

## How to fix

Close F-H1 and F-H2 first, then re-baseline a fixed-seed reference year (`bun run reference:year`) to confirm a managed tank out-earns an unmanaged one. See findings and fixes.
