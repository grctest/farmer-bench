# Stage 3 — Fidelity effect

Does `subscriptionNoiseMultiplier` tighten actual readings once subscribed?

## Evidence matrix

| Check | Result | Evidence |
| --- | --- | --- |
| Multiplier helper | Yes | `src/farmbench/engine/info-subscriptions.ts:158-169` |
| Live in scouting reading | Yes | `scoutingSubscriptionMultiplier` `info-subscriptions.ts:207-222` → `src/farmbench/tools/registry/field-work.ts:836`
| Live in observation readout | Yes | `observe.ts:3036` |
| Live in `get_subscriptions` | Yes | `info-economy.ts:568-571` |
| Live in `get_advice` noise | Via per-source helper, not this one | `adviceSubscriptionMultiplier` `info-subscriptions.ts:252-287` called at `info-advice.ts:549-554`
| Per-source coverage respected | Yes | `coveredNoiseMultiplier` `info-subscriptions.ts:229-245` |

## Trace

- Tool/schema: `subscriptionNoiseMultiplier(subscriptions, current, kinds?)`.
- Handler: multiplies active subscription factors, clamp 0.15..1.
- Engine mutation: none.
- Source symbol: `src/farmbench/engine/info-subscriptions.ts#subscriptionNoiseMultiplier`.
- Evidence class: source-verified.

Verdict: Functional. It tightens scouting and is published; advice uses the stricter per-source helper.
