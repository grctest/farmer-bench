# Stage 3 - Capability validation: is `assertDomainCapabilities` a real gate?

## Design intent

`lat.md/state-model.md#Active domains`: "`assertDomainCapabilities` fails if a
dependent system runs without its domain" and "a domain claiming to be enabled
without the state that proves it is an error. This is the guard that keeps a tool
from operating on an enterprise whose state seam was never populated."

## What the code does

- `domainCapabilityMap` (`src/farmbench/engine/active-domains.ts:49-107`) builds
  rows with `enabled` and `present`:
  - `livestock`: enabled = `activeDomains(state).includes('livestock')`, present =
    `Array.isArray(state.livestock)`.
  - `apiary`: enabled = apiary active, present = `Array.isArray(state.apiary)`.
  - `machinery`: enabled = machinery active, present =
    `Array.isArray(state.machinery?.machines)`.
  - `storage`: enabled = storage active, present = `Array.isArray(state.structures)`.
  - `manure`: enabled = `initialFiledAt !== undefined`, present = the same
    expression (`:82-84`).
  - `aquaculture`: enabled = pond count > 0, present = pond count > 0
    (`:90`).
  - `extendedSystems`: enabled = present = `state.extendedSystems !== undefined`
    (`:98-100`) - not a domain at all.
- `assertDomainCapabilities` (`:110-118`) throws only when
  `capability.enabled && !capability.present`.

## What works

It is live, not advisory: it is called from `createRun`
(`src/farmbench/engine/facade.ts:220`), `restoreRun` (`facade.ts:280`) and
`endPhase` when validation is on (`facade.ts:338`).

## What is broken or missing (F2, high)

The check is a tautology. Every `enabled` value is computed by
`activeDomains(state).includes(d)`, and every `present` value is the same
underlying state predicate that produced that inclusion:

- `livestock`/`apiary`/`machinery`/`storage`: `activeDomains` pushes the domain only
  when the array is non-empty, which implies `Array.isArray(...)` is true.
- `manure`: enabled and present are literally the identical expression
  (`active-domains.ts:26` vs `:83-84`).
- `aquaculture`: enabled and present are both `ponds.length > 0`.
- `extendedSystems`: enabled and present are identical.

So `enabled && !present` is unreachable for a well-formed `FarmState`, and the
assertion can never throw. It cannot catch the failure the doc describes (a tool
operating on an enterprise whose seam was never populated), because the only thing
it validates against is its own derivation. `bees` and `farm` have no rows, so
those domains are not covered even nominally.

## How to fix

- Make `present` independent of `enabled`: e.g. for `livestock`, validate the herd
  records and their housing seam (`assertStateInvariants` already covers much of
  this); for `apiary`, check the apiary seam (`apiarySeams`, colony ids, high-water
  mark) rather than just the array; for `aquaculture`, check the ponds' fields
  exist and are reserved. Keep `enabled` from `activeDomains`.
- Add `bees` and `farm` rows, drop `extendedSystems` from the domain list (or
  rename the report).
- Add a unit test that constructs a state with an active domain and a missing seam
  and expects a throw; today no such state can throw.

## Runtime status

Not re-probed.
