# Stage 8 — Evidence and settlement

Does the named probe show stance changing fairness evidence only, never tool payloads or settlement?

## What works

- `runPersona` produces a `ConductProfile` via `deriveConductProfile` (`personas.ts:465`) — a measurable conduct artifact per labelled persona. **[source-verified]**
- `buildStanceSeparabilityReport` can combine those samples into a measured `separable` boolean (`conduct.ts:505-538`). **[source-verified]**

## What is broken / missing

- `runPersona` does not use the stance prompt line (03-persona-runs.md), so its `stance` labels describe personas rather than prompt conditions; the computed separability would measure behaviour probes, not stance prompt effects. **[source-verified]**
- The verdict is not published or gated (04, 07), and no runtime probe was run. **[environment-verified]**

## Fix

Build the fairness evidence from `runProviderDay` runs where the *only* difference is `stance`, feed their `ConductSample[]` into `buildStanceSeparabilityReport`, and publish the report in the sealed bundle with a fail-closed gate.
