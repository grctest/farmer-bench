# 06 — Active domains and tool prerequisites

## What the docs require

- `lat.md/state-model.md` (`Active domains`, lines 43-45) says
  `hasDomain`/`activeDomains` resolve what is live, `domainCapabilityMap`
  reports `enabled` and `present`, and `assertDomainCapabilities` fails if a
  dependent system runs without its domain.
- The same paragraph says legacy state legitimately omits a seam, but a
  domain claiming to be enabled without the state that proves it is an error.
- `lat.md/error-model.md` (`Tool result codes`) says the dispatcher returns
  boundary codes before handlers run.

## Guards inspected

| Guard | Source | Behaviour |
|---|---|---|
| `activeDomains` | `src/farmbench/engine/active-domains.ts:16` | Always includes `farm`; adds `livestock` on non-empty herds, `apiary`/`bees` on colonies, `machinery` on machines, `storage` on structures, `manure` on a filed MMP, `aquaculture` on pond count. |
| `domainCapabilityMap` | `src/farmbench/engine/active-domains.ts:49` | Returns `enabled`, `present` and a note for each optional domain. |
| `assertDomainCapabilities` | `src/farmbench/engine/active-domains.ts:155` | Throws `enabled domain <d> is not configured` when `enabled && !present`. |
| Dispatcher prerequisite gate | `src/farmbench/runner/dispatcher.ts:1305` | If `tool.prerequisite` is set and `!hasDomain(state, prerequisite)`, returns a rejected envelope with code `TOOL_NOT_AVAILABLE`. |
| `canonicalToolCode` | `src/farmbench/tools/tool-codes.ts:70` | Maps `TOOL_NOT_AVAILABLE` → canonical `PHASE_NOT_ALLOWED`. |
| `facade.endPhase` / `restoreRun` | `src/farmbench/engine/facade.ts:333`, `:281` | Calls `assertDomainCapabilities` only when full validation is active (night close / `validateAlways`, or restore). |

## Runtime probes (`runtime-probed`)

| Probe | Result | Verdict |
|---|---|---|
| `assertDomainCapabilities` on starting state | no throw | pass |
| Starting capability rows | `livestock`: enabled=true/present=true; `apiary`: false/true; `machinery`: true/true; `storage`: true/true; `manure`: false/false; `aquaculture`: false/false; `extendedSystems`: true/true | no `enabled && !present` row exists |
| `apiary: []` | `apiary` row enabled=false, present=true; `assertDomainCapabilities` no throw | pass |
| MMP filed state | `manure` row enabled=true, present=true; no throw | pass |

## Finding F3 — `assertDomainCapabilities` is structurally tautological

Every row in `domainCapabilityMap` derives `enabled` from the same expression
used for `present` (or a weaker one):

- `livestock`: `enabled = state.livestock.length > 0`, `present =
  Array.isArray(state.livestock)` (always true for well-typed state);
- `apiary`: same shape;
- `machinery`: `enabled = state.machinery.machines.length > 0`, `present =
  Array.isArray(state.machinery?.machines)`;
- `storage`: `enabled = state.structures.length > 0`, `present =
  Array.isArray(state.structures)`;
- `manure`: both use the same `initialFiledAt !== undefined` test;
- `aquaculture`: both use `ponds.length > 0`;
- `extendedSystems`: `enabled === present` by literal equality.

Therefore the `if (capability.enabled && !capability.present)` condition can
never be true for any reachable `FarmState`, and `assertDomainCapabilities`
can never throw. The probe could not produce a failing state because the
predicate is unsatisfiable.

The actual domain gate is the dispatcher prerequisite check (`hasDomain`),
which currently gates 14 livestock tools with `TOOL_NOT_AVAILABLE` (surface
code `PHASE_NOT_ALLOWED`, rawCode `TOOL_NOT_AVAILABLE`). If the intent is a
defence-in-depth check that an "enabled" enterprise has its state seam
populated, `assertDomainCapabilities` is dead code.

### Exact fix

In `src/farmbench/engine/active-domains.ts#domainCapabilityMap` (lines 49-107),
separate "enabled" from "present". Use an explicit enablement authority
(for example `runConfig.enabledDomains` if it exists, or a persisted
enterprise flag) for `enabled`, and keep the state-evidence predicates for
`present`. For legacy state where a seam is intentionally omitted, keep
`enabled: false`. Then `assertDomainCapabilities` has a reachable failure
condition. If no explicit enablement flag is desired, remove
`assertDomainCapabilities` and document the dispatcher `hasDomain` gate as the
single domain authority rather than leaving an unsatisfiable assertion.

Also note the dispatcher does not call `assertDomainCapabilities` after tool
commits (`dispatcher.ts:1658-1680` calls only `assertStateInvariants` and
`assertNoCatalogReferences`). If the guard is made live, call it there as
well.

## Evidence

- `runtime-probed`: capability rows and `assertDomainCapabilities` calls
  above.
- `source-verified`: `active-domains.ts:16-163`, `dispatcher.ts:1305-1325`,
  `dispatcher.ts:1658-1680`, `tool-codes.ts:64-85`.
- `doc-verified`: `lat.md/state-model.md` (`Active domains`),
  `lat.md/error-model.md` (`Tool result codes`).

## Post-implementation resolution

The unsatisfiable `assertDomainCapabilities` guard was removed along with its
facade call sites, and `lat.md/state-model.md` now documents the dispatcher
`tool.prerequisite`/`hasDomain` gate as the live domain gate (canonical F3).
Regression case: `tests/unit/engine/invariant-hardening.test.ts`
(`domain prerequisite gate`).
