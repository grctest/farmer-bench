# Capability validation

## Scope

Trace `assertDomainCapabilities` and the capability map; does activation actually validate the
new domain's capabilities at a live mutation boundary?

## What the code does

`src/farmbench/engine/active-domains.ts#domainCapabilityMap` builds rows
`{ domain, enabled, present, note }`. `assertDomainCapabilities` throws only when
`capability.enabled && !capability.present`.

Live caller chain (all in `src/farmbench/engine/facade.ts`):

- `createRun` — `facade.ts:223`
- `restoreRun` — `facade.ts:283`
- `endPhase` — `facade.ts:338`, only when `validate` is true (`validateAlways` or night close)
- `applyFieldZones` — `facade.ts:388` (zero production callers; test-only)

The dispatcher's per-tool commit boundary checks state invariants and catalog references
(`src/farmbench/runner/dispatcher.ts:1660-1665`) but does **not** call `assertDomainCapabilities`.

## Why the gate is cosmetic (F1)

For every row, `enabled` and `present` are computed from the same state predicate:

| Domain | `enabled` | `present` |
|---|---|---|
| livestock | `has('livestock')` = `state.livestock.length > 0` | `Array.isArray(state.livestock)` |
| apiary | `has('apiary')` = `state.apiary.length > 0` | `Array.isArray(state.apiary)` |
| machinery | `has('machinery')` | `Array.isArray(state.machinery?.machines)` |
| storage | `has('storage')` | `Array.isArray(state.structures)` |
| manure | `initialFiledAt !== undefined` | same expression |
| aquaculture | `ponds.length > 0` | same expression |
| extendedSystems | `extendedSystems !== undefined` | same expression |

`enabled` can only be true when the corresponding state exists, so `enabled && !present` is
unreachable for invariant-valid state; `assertStateInvariants` rejects malformed state first.
There is no configuration source that could enable a domain without state, which is what the
`lat.md/state-model.md#Active domains` contract claims this guard catches.

## Probe (seed `"1"`)

- `assertDomainCapabilities(baseState)` and `assertDomainCapabilities(grownState)` after apiary
  activation both returned without throwing.
- Every capability row reported `enabledImpliesPresent = true` (probe B).
- On a fresh farm the apiary row is `{ enabled: false, present: true, note: "no apiary state
  (legacy)" }` — `present` is true because apiary is a permanent core array, so it does not
  separate intentionally absent seams from misconfigured ones.
- No test in `tests/` references `assertDomainCapabilities` or exercises a failure.

## What works / what is broken

- **Works:** the check is wired into create/restore/night-close and order-safe.
- **Broken:** the capability check cannot fail on realistic state and therefore provides no
  enforcement; the "present" flag is not an independent evidence source for the core arrays.
- **Missing:** no live check at the per-tool mutation boundary, so a handler that produced bad
  domain state would be caught by `assertStateInvariants` (if at all) rather than by this gate.

## Status

- Evidence class: `source-verified` + `runtime-probed` (seed 1)
- Outcome: **cosmetic / advisory only** — not a real enforcement gate.

