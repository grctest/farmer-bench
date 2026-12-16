# Stage 3 — Fidelity effect

Question: does `subscriptionNoiseMultiplier` tighten actual readings once subscribed?

## What works

- `src/farmbench/engine/info-subscriptions.ts#subscriptionNoiseMultiplier` multiplies active subscriptions' catalog multipliers (optionally filtered by kind) and clamps to `[0.15, 1]` (source-verified, lines 162–173).
- Live consumers: `src/farmbench/engine/observe.ts` line 4137 (published info slice), `src/farmbench/tools/registry/info-economy.ts` line 604 (`get_subscriptions` readout) and line 988 (strip-trial noise), and `scoutingSubscriptionMultiplier` used by scouting (`info-economy.ts` line 689 and `src/farmbench/tools/registry/field-work.ts` line 854).
- `adviceSubscriptionMultiplier` (lines 256–296) is coverage-specific: an uncovered source keeps fidelity 1, and a covered source gets only the matching kind's multiplier, floored at 0.15.

## What is broken or missing

- The observation-level product and the per-read multiplier are different quantities with the same name `noiseMultiplier`; an agent comparing them sees a false improvement (F3).

## Evidence

- Source-verified: `info-subscriptions.ts`; call sites listed above.
