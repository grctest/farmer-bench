# Stage 6 — Tick-set assertion

**Question (prompt §3.6, §4):** trace `assertSameSystemSet`; is it invoked on
real tick runs, and does a fixed-seed run before and after activation use the
identical system set?

## What the design says

- `lat.md/simulation#Simulation core#Tick ordering` — when the caller supplies
  `expected`, `assertSameSystemSet` demands an exact name match (no subsets, no
  extras); a silent divergence throws.
- `lat.md/architecture#Architecture#Rulesets and comparability` — the frozen
  system set and the assertion keep no-op/provider/shock runs comparable.
- `lat.md/design-decisions#Design decisions#Comparability contracts` — the
  assertion compares names only, so different instances of the same slot still
  satisfy it.

## Live caller chain (source-verified)

`src/farmbench/engine/tick.ts#assertSameSystemSet` (127-141) maps systems to
names, computes `missing`/`extra`, and throws `TypeError` on any difference (no
order check here — order is enforced separately by `validateSystemOrder`,
tick.ts:143-163).

`src/farmbench/engine/tick.ts#runTick` (83-120) calls it at line 91 **only when
`expected !== undefined`**, then `validateSystemOrder`, advances the clock,
runs systems in `CANONICAL_SYSTEM_ORDER`, and checks invariants (summary always,
full hub when `validate`).

`runTick` has exactly one production caller:
`src/farmbench/engine/facade.ts#endPhase` (line 340). `endPhase` passes
`resolvedExpected`:

- normal engine callers (`validity/performance.ts:171,458-459`,
  `validity/nightly-harness.ts:191-192`) pass no systems/expected, so facade
  computes `resolvedExpected = standardSystemNames(defaultOptions)` (326-328)
  and asserts.
- the dispatcher path (`runner/phase-advance.ts:116`) passes
  `session.systems` and `session.expectedSystems`; `expectedSystems` was frozen
  at `createSession` (`dispatcher.ts:467`).

So **`assertSameSystemSet` runs on every real phase tick** in both engine-only
and agent sessions. A lookup confirms `endPhase(run, systems)` with no expected
never occurs in `src/`.

## Before vs after activation

`session.expectedSystems` is computed once in `createSession` from the catalog
(dispatcher.ts:435-467) and stored on the session for the season; activation
tools mutate `state` only, never `session.expectedSystems` or `systemOptions`.
Therefore a baseline run and a post-activation run of the same session/catalog
assert the **identical** expected set; there is no code path for a purchase to
add or drop a tick system. This is the positive result the lens sought.

**Runtime probe: not run** (no tests / no fixed-seed dispatcher probe per operator
instruction). This conclusion is static: the only `runTick` caller always passes
an `expected` derived from a catalog-fixed `systemOptions`, and no activation
handler writes to those options.

## Caveat (F5) — self-referential contract

`defaultOptions` (facade.ts:304-314) is used both to build `createStandardSystems(defaultOptions)`
and to compute `standardSystemNames(defaultOptions)`. The assertion therefore
verifies *internal consistency* of one assembly, not an independent domain→system
coverage rule. If a catalog omitted `apiary` while an apiary domain were active
by some other seam, both actual and expected would omit `apiary` and the check
would pass. In the shipped bundle `animals`/`apiary`/`events` are required
(loader.ts:94-103), so this is a latent comparability risk, not an active break.

## Verdict

- **Works:** exact-set assertion live on every tick; no activation can change
  the asserted set; order and duplicate checks also live.
- **Gap (Medium, F5):** the expected set is derived from the same options as the
  actual set, so cross-catalog/domain coverage is not independently guaranteed.
