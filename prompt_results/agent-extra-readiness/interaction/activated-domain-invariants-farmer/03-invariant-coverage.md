# 03 — Invariant coverage

_Stage 3: trace `assertStateInvariants`; does it validate the newly active domain instead of
skipping validators registered only for the initial set?_

## What the docs promise

- `lat.md/invariants.md#Invariant hub`: one hub, a fixed order over the per-domain delegates;
  "invariants run on every validated tick and on every persisted read, making corruption fail
  fast."
- Delegates return early when an optional seam is absent, so standard openings still pass.

## Source trace (source-verified)

- Hub: `src/farmbench/engine/state/invariants.ts:129` (`STATE_INVARIANT_DOMAINS`) and
  `:256` (`assertStateInvariants`) — **85** domain-labeled checks, executed unconditionally in
  list order. `stateInvariantVerdicts` (`:264`) runs the same list with per-domain isolation.
- No check is gated on "which domains were active at session creation": the list is static and
  each validator itself guards its seam with `if (seam === undefined) return`. That means a
  newly active domain is validated on the very next tick, and a domain that is inactive is
  simply skipped by its validator's own early return.
- Live callers of `assertStateInvariants` (all confirmed by ripgrep):
  - `src/farmbench/runner/dispatcher.ts:1660` — after every mutating tool call (rejects the
    envelope with `INVARIANT_VIOLATION` on failure);
  - `src/farmbench/engine/tick.ts:122` — `runTick` when `options.validate` is on;
  - `src/farmbench/engine/facade.ts:221,281,337,386` — run create/restore;
  - `src/farmbench/persistence/snapshot-storage.ts:378` — persisted snapshot read;
  - `src/farmbench/engine/scheduler/index.ts:1601`, `src/farmbench/engine/effects.ts:117`,
    `src/farmbench/cli/commands/verify-run.ts:28` — supporting paths.
- `tick.ts:110` also runs the cheap `assertSummaryInvariants` tier every tick before the full
  hub, so cash/ledger drift is rejected on the tick that introduced it.

## Runtime probe (seed 1)

After all eight domains were active (probe 02):

- `stateInvariantVerdicts(state).length === 85`, and all 85 pass on the clean final state.
- For each domain, a single field was corrupted in an in-memory clone and the hub was re-run:

| Domain | Corruption | Hub verdict that failed | Message |
|---|---|---|---|
| farm | `fields[0].soil.nitrateNitrogenKgHa = -5` | `soils` | soil nitrogen or physical pools are invalid |
| livestock | `livestock[0].healthPct = 200` | `livestock` | herd H-001 health must be between 0 and 100 |
| apiary | `apiary[0].colony.miteLevel = 5` | `livestock` | colony B-001 has invalid condition |
| machinery | `machinery.machines[0].condition = 200` | `conditions` | state condition must be between 0 and 100 |
| storage | `structures[0].condition = -1` | `structures` (+ `conditions`) | structure barn is invalid |
| manure | `manureManagementPlan.initialFiledAt.day = 999` | `compliance` | manure management plan state is invalid |
| aquaculture | `aquaculture.ponds[0].healthPct = 200` | `expansion` | fish pond is invalid |

No active domain had zero failing checks. So coverage is **not** cosmetic: each newly active
domain is actually validated, by an existing hub entry, on the same state object the dispatcher
commits.

## Broken or missing for an agent

1. **Validator failures are not observable in the read-only status view.** The per-domain
   verdict list exists in the engine (`stateInvariantVerdicts`) but is surfaced only in the
   software UI (`src/_astro/src/components/game/integrity-desk.tsx:512`), not through
   `get_observation`. An agent that wants to check "is my new domain still well-formed" has no
   read tool for it (it would only learn from a rejected call).
2. **`assertDomainCapabilities` is tautological.** `domainCapabilityMap` derives `enabled` from
   `activeDomains(state)` and `present` from the same state field
   (`src/farmbench/engine/active-domains.ts:49-153`), so `enabled && !present` can never hold
   for a derived state; the guard is code-only and cannot catch a misconfigured seam.
3. **Aquaculture/`expansion` ownership is indirect.** Pond validation lives under the
   `expansion` verdict label (`assertExpansionState` in
   `src/farmbench/engine/state/invariants-extra.ts:253-287`), so a failure attributes to
   "expansion" rather than an aquaculture-labeled entry. This is cosmetic but undercuts the
   doc's "one bad field names exactly one owner".

## How to fix

- Expose a compact read-only `invariantStatus` (or `domains[].validated`) in the observation:
  call `stateInvariantVerdicts(state)` (or a cheaper cached digest) and publish only the
  pass/fail flags and the first message; it is read-only and does not repair state.
- Make `assertDomainCapabilities` compare a persisted capability/flag against state, or delete
  it and rely on `hasDomain` + tool handlers; as written it cannot fail on derived state.
- Optionally rename the pond validator's verdict label from `expansion` to `aquaculture` so
  per-domain attribution matches the public domain list.

Evidence: `probes/probe-02-invariant-coverage.seed1.ts` (+ `.out`).
