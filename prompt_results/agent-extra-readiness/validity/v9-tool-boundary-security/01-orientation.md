# Stage 1 - Orientation

## What the docs promise

- `lat.md/validity.md#Independent verifiers`: "V9 recomputes the tool boundary
  and secret scan ... all failing closed when a hook is missing."
- `lat.md/design-decisions.md#Gameability resistance`: anti-exploit probes and
  secrecy boundaries remove free wins.
- `lat.md/public-api.md#Tool envelopes`: the provider sees a curated tool surface; placeholders are hidden.
- `lat.md/validity-evidence.md#Capabilities and disclosure`:
  `capabilityEnforcementReport` "requires both declared and exposed tool lists,
  measures the boundary from them, and fails closed without them (no boolean
  fallback)"; `secretExposureScan` scans real credential values because
  "scanning variable names is not evidence of leakage".

## What V9 must prove

1. No registered tool exposes shell/file/network access.
2. No exported tool schema leaks credential/seed/hidden-state keys.
3. No tool offers raw RNG or future state.
4. Every exposed tool is declared (and vice versa).
5. No real credential value appears in a public payload.

## What the agent sees

`--self-check` prints the `capabilities` record
(declaredToolsOnly, forbiddenCapabilities, exposedSecrets, pass) and the V9 gate
line appears in `release.results` with its evidence string
(validity-gates.ts:110-116).
