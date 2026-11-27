# Stage 3 — Capability validation

Trace `assertDomainCapabilities` and `domainCapabilityMap`: does activation validate a new domain's capabilities at a live mutation boundary?

## What the design promises

`lat.md/state-model.md#Active domains` says `src/farmbench/engine/active-domains.ts#assertDomainCapabilities` "fails if a dependent system runs without its domain". `lat.md/architecture.md#Rulesets and comparability` relies on this to keep physics honest. The prompt's suspected seam is whether this is a real enforcement gate or an advisory helper.

## Live-caller chain (it is not unpublished)

`assertDomainCapabilities` has three live callers in `src/farmbench/engine/facade.ts`:

| Caller | Line | Boundary |
|---|---|---|
| `createRun` | `facade.ts:155` | opening state construction |
| `restoreRun` | `facade.ts:211` | snapshot restore |
| `endPhase` | `facade.ts:271` | Night-close / `FARMBENCH_VALIDATE=always` mutation boundary |

So the helper is wired into real mutation boundaries. The question is whether it enforces anything.

## Why the gate is a no-op

`assertDomainCapabilities` (`active-domains.ts:110-118`) throws only when `capability.enabled && !capability.present`. But `domainCapabilityMap` (`:49-107`) derives `enabled` from the *same* state-presence expression as `present`:

| Domain | `enabled` | `present` |
|---|---|---|
| livestock | `has('livestock')` = `livestock.length > 0` (`:57`) | `Array.isArray(state.livestock)` (`:58`) |
| apiary | `apiary.length > 0` (`:63`) | `Array.isArray(state.apiary)` (`:64`) |
| machinery | `machinery.machines.length > 0` (`:69`) | `Array.isArray(state.machinery?.machines)` (`:70`) |
| storage | `structures.length > 0` (`:75`) | `Array.isArray(state.structures)` (`:76`) |
| manure | `initialFiledAt !== undefined` (`:81`) | identical expression (`:83-84`) |
| aquaculture | `ponds.length > 0` (`:88`) | identical expression (`:90`) |
| extendedSystems | `extendedSystems !== undefined` (`:99`) | identical expression (`:100`) |

For the array-backed domains, `enabled` being true *requires* the array to exist, which makes `present` true. For the other three, the two booleans are literally the same expression. The failure condition is therefore unsatisfiable for any state that reaches the gate. If a seam is actually missing, `activeDomains` throws a raw `TypeError` on `.length` before `assertDomainCapabilities` can emit a typed domain error.

The probe confirms this:

- `throwsOnOpening:false`, `throwsAfter:false` (all three activations).
- After activation, every capability row has `enabled === present` (`allEqualAfter:true`).
- Mid-season probe: `gateThrows:false` at day 181, after bee activation, after the second enterprise, and at end of year.
- `buildObservation` mirrors the same dead condition for alerts: `observe.ts:1987-1995` pushes a `domain:X is not configured` alert only when `!enabled || present` is false — i.e. the high-severity domain alert can never fire either.

The one `enabled !== present` row ever observed is apiary at opening: `enabled:false, present:true` (empty-but-present array). That is the harmless direction the guard ignores, which further illustrates that the guard was pointed at a state that cannot occur.

## Capability map is also incomplete for new domains

Even setting the unsatisfiable guard aside, `domainCapabilityMap` checks only array/flag existence, not configuration. The mid-season probe established a colony whose `placementConfigured` is `false` (`registry-livestock-bees.ts:127` sets it), yet the very next `domainCapabilityMap` reports `apiary.present:true` and no alert. Likewise `buy_machine` can mint a machine with `leadTimeDays > 0` before delivery while `machinery` is reported present. So "capability present" does not mean "the seam is configured to do the work of that domain".

## What works

The helper is not dead code — it is called at three real boundaries — and it does not crash on any probed state. Its intent (detect enabled-without-backing-state) is reasonable; only its implementation is vacuous.

## How to fix

1. Derive `enabled` from an independent signal. Have activation handlers record an explicit domain-activation stamp in state (e.g. `extendedSystems.activeDomains`), then make `assertDomainCapabilities` compare that stamp against the backing seam. That makes `enabled && !present` reachable.
2. Strengthen `present` per domain: apiary requires at least one colony with `placementConfigured === true`; machinery requires at least one delivered machine; storage requires a functional structure; manure requires a filed MMP; aquaculture requires a stocked pond.
3. Make `activeDomains` null-safe (use `?.length ?? 0`) so a missing seam yields the typed capability error instead of a `TypeError`.
4. Add a negative unit test that constructs enabled-without-configured state and asserts `assertDomainCapabilities` throws with the domain name in the message.
