# Stage 8 — Evidence and settlement

Final verdict on the domain-activation tick-set lens.

## Intent (docs)

`lat.md/state-model.md#Active domains`, `lat.md/simulation.md#Tick ordering`.

## Evidence assembled

- **[source-verified]** live chains: `activeDomains` → `observe.ts:2540` / `facade.ts:187,247,308`; `assertDomainCapabilities` → `facade.ts:187,247,308`; `createStandardSystems`/`standardSystemNames` → `dispatcher.ts:426-427`; `assertSameSystemSet` → `tick.ts:88`.
- **[runtime-probed]** seed-1 helper run showed domain derivation from state, `present:true` rows for absent seams and a normal return from `assertDomainCapabilities`.
- **[committed-artifact]** `b22a8a34` added `capabilities: domainCapabilityMap(state)` to `buildObservation`.
- No full 365-day dispatcher run (`bun` unavailable); no before/after tick transcript is claimed.

## Verdict

**The headline guarantee holds**: domains grow from state, the tick-system set does not change, and `assertSameSystemSet` is live. Three residual findings: a tautological capability gate (F1), no tool-visible system set (F2), and a frozen expected-set snapshot (F3).
