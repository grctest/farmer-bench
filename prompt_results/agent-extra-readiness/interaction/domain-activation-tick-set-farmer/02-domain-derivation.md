# Stage 2 - Domain derivation: how the initial set is derived and how it grows

## Design intent

`lat.md/state-model.md#Active domains`: "Optional enterprises activate from state
presence, not from configuration flags." `farm` is always active; livestock,
apiary/bees, machinery, storage, manure and aquaculture activate on their state
seams.

## What the code does

`activeDomains` (`src/farmbench/engine/active-domains.ts:11-35`) is a pure read of
`FarmState`:

| Domain | Predicate | Line |
|---|---|---|
| `farm` | always | `:12` |
| `livestock` | `state.livestock.length > 0` | `:13-15` |
| `apiary`, `bees` | `state.apiary.length > 0` | `:16-18` |
| `machinery` | `state.machinery.machines.length > 0` | `:19-21` |
| `storage` | `state.structures.length > 0` | `:22-24` |
| `manure` | filed MMP `initialFiledAt !== undefined` | `:25-30` |
| `aquaculture` | pond count > 0 | `:31-33` |

`hasDomain` (`:6-8`) delegates to it, and `activeEnterpriseDomains` (`:38`) is a
plain alias. There is no cached snapshot: every call recomputes from the state
object passed in.

The initial set is therefore derived from the opening state, not from config:
`buildStartingState` (`src/farmbench/engine/scenario.ts`) seeds one layer herd,
the starting fleet, structures and an empty apiary, so day-1 domains are
`farm, livestock, machinery, storage`.

## What works

- Derivation is live and free of config flags; a state with no herd has no
  `livestock` domain (`tests/unit/runner/agent-surface.test.ts:326-327` asserts
  livestock present and apiary absent on the opening state).
- Aquaculture growth from a real pond is covered by
  `tests/unit/engine/crop-animal-expansion.test.ts:727-729` and
  `tests/unit/agent-readiness-v2-p2-crossfile.test.ts:501-520`.
- The set can only grow through state presence, so a purchase is the only growth
  path (stage 4).

## What is broken or missing

- `activeEnterpriseDomains` has zero callers in `src/` or `tests/` (grep), so the
  compatibility alias is dead export (F5, low).
- The `bees` domain is published by `activeDomains` but has no row in
  `domainCapabilityMap` (`active-domains.ts:49-107`), so capability reporting and
  domain reporting use different vocabularies (part of F2).

## How to fix

- Remove the alias or route a caller through it; add a `bees` capability row that
  checks the apiary seam (F2).

## Runtime status

Not re-probed.
