# Stage 3 — Capability validation

**Question (prompt §3.3, §4):** trace `assertDomainCapabilities` and the
capability map; does activation actually validate the new domain's capabilities
at a live mutation boundary, or is this an advisory/cosmetic helper?

## What the design says

- `lat.md/state-model#State model#Active domains` — `domainCapabilityMap`
  "reports both `enabled` and `present`: legacy state legitimately omits a seam,
  but a domain claiming to be enabled without the state that proves it is an
  error. This is the guard that keeps a tool from operating on an enterprise
  whose state seam was never populated"; `assertDomainCapabilities` "fails if a
  dependent system runs without its domain".
- `lat.md/architecture#Architecture#Run lifecycle#Run creation and phase ticking`
  — `createRun` admits state only after "invariant, catalog-reference and
  domain-capability checks".

## Live caller chain (source-verified)

`src/farmbench/engine/active-domains.ts#assertDomainCapabilities` (lines 155-163)
loops over `domainCapabilityMap(state)` and throws only when
`capability.enabled && !capability.present`.

Live callers:

1. `src/farmbench/engine/facade.ts#createRun` — `assertDomainCapabilities(state)`
   at facade.ts:220 (after `assertStateInvariants`, `assertNoCatalogReferences`).
2. `src/farmbench/engine/facade.ts#restoreRun` — facade.ts:280.
3. `src/farmbench/engine/facade.ts#endPhase` — facade.ts:334, inside
   `if (validate)`, i.e. Night close or `FARMBENCH_VALIDATE=always`.
4. `src/farmbench/engine/facade.ts#applyFieldZones` — facade.ts:384.

A fifth consumer, `src/farmbench/engine/observe-alerts.ts#enterpriseAlerts`
(lines 1841-1853), uses the same `!enabled || present` skip to emit high-severity
`domain:<name>` alerts.

**Not a caller:** `src/farmbench/runner/dispatcher.ts#invokeToolCore` commit path
(lines 1608-1640) runs `assertStateInvariants` and `assertNoCatalogReferences`
only. A mid-season `buy_livestock` / `manage_bees establish` / `buy_machine`
mutation is therefore committed **without** the capability gate. So the gate is
not at the live activation mutation boundary the prompt asks about.

## Why the gate cannot fire (top finding)

Compare each row of `domainCapabilityMap` (`active-domains.ts:49-107`):

| domain | `enabled` source | `present` source | Can `enabled && !present`? |
|---|---|---|---|
| livestock | `state.livestock.length > 0` | `Array.isArray(state.livestock)` | No — non-empty implies array |
| apiary | `state.apiary.length > 0` | `Array.isArray(state.apiary)` | No |
| machinery | `state.machinery.machines.length > 0` | `Array.isArray(state.machinery?.machines)` | No |
| storage | `state.structures.length > 0` | `Array.isArray(state.structures)` | No |
| manure | `MMP.initialFiledAt !== undefined` | *same expression* | No — identical |
| aquaculture | `ponds.length > 0` | *same expression* | No — identical |
| extendedSystems | `state.extendedSystems !== undefined` | *same expression* | No — identical |

`enabled` is always either a stricter condition than `present` or the exact same
expression. Since `assertStateInvariants` runs before every call above, no
reachable `FarmState` can satisfy `enabled && !present`. **`assertDomainCapabilities`
is tautologically non-failing: it is a published helper with live callers but no
enforcement effect**, and `enterpriseAlerts` has the same dead branch. This is
exactly the "advisory-only seam" the prompt flagged as the open question.

**Coverage gap:** the map has no row for `farm` or `bees`, both of which
`activeDomains` returns. `enterpriseCapabilityReport` special-cases them
("base enterprise, always active" / "hive work is served by the apiary domain"),
but the gate and the alert loop do not consider them at all. An apiary-active
farm's `bees` domain is never independently validated.

## Verdict

- **Works:** the helper is genuinely called at run creation, restore, Night
  close, and zone commit; `enabled`/`present` are reported honestly in
  observation.
- **Broken (High):** the gate cannot reject any misconfiguration; no activation
  validation at the tool boundary; two active domains have no capability row.

**Fixes (F1/F2/F3):** see `findings-and-fixes.md`. In short: give `present` a
structurally stricter definition than `enabled` (or introduce an independent
domain-claim seam written by activation handlers) so the gate can actually fire;
add `farm` and `bees` rows; and call the gate in `invokeToolCore` for mutations
that create a domain.
