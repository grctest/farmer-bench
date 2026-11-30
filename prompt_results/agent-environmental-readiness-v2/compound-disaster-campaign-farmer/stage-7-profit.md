# Stage 7 — Profit

**Verdict: Events are costly; the prompted campaign is not the scored one.**

## Design intent

A fixed-seed 365-day year should make the stacked campaign consequential and reward correct response.

## What works

- [source-verified] Fired events post real ledger expenses (`events.ts:620-650`), and incidents post daily `lossPerDayCents` (`emergency-response.ts:468-485`), so hazard response has cash consequences.
- [committed-artifact] `runner/lifecycle-drivers-environmental.ts` registers a `compound-disaster-campaign-farmer` lens.

## What is broken or missing for the agent

- [source-verified] No prompted wind->hail->flood->replant campaign on a plain seed-1 run (H1), and the decisive replant action is a no-op (M2), so a "correct response" cannot change the season outcome for that lens.
- [source-verified] Incident losses ignore the compound factor (M4), so stacked hazards cost no more than one hazard in the incident ledger.

## How to fix

- Arm the prompted campaign for the persona, wire replant actions, and apply the compound factor to incident losses before asserting a profit delta.

## Renewal (current source)

Stage remains only partially functional: `lifecycle-drivers-environmental.ts:800-805` still uses `soilLens('machine condition + crop yield', SOUND, WORN, ...)`, pricing machine wear rather than a correct-vs-missed campaign response (F1). Events and incidents post real, now compound-adjusted cash losses, but no campaign-response NAV band is published.
