# Immutability discipline — code-quality audit (analysis only)

This folder audits FarmBench's `FarmState` mutation discipline against
`code-quality-prompts/13-immutability-discipline.md` and the immutable-state model in
`lat.md/design-decisions.md#Immutable state`, `lat.md/state-model.md`,
`lat.md/state-seams.md`, `lat.md/invariants.md`, and
`lat.md/simulation.md#Farm state and invariants`. It traces the six-step loop
(1. find mutations → 2. return new state → 3. preserve canonical shape → 4. keep
order stable → 5. verify cache safety → 6. validation) and records source-verified
findings with exact, symbol-level **PROPOSED** fixes.

**This is a READ-ONLY audit.** No source file, test, config, `lat.md/`, README,
CONTRIBUTING, plan, deferred, or generated file was changed — not one line. Every
instruction in the spec that says "rewrite", "eliminate", "apply", "return new
state", or "fix" is recorded as a proposal in [findings-and-fixes.md](findings-and-fixes.md),
with file path, symbol, current construct, concrete replacement, and evidence.
Implementation is a separate, explicit follow-up request from the operator.

## Scope and method

- Read the non-test design docs first, per spec section 1: the five highlighted
  `lat.md` files plus `lat.md/architecture.md`, `lat.md/provenance-integrity.md`,
  and `lat.md/engine-support.md`; `plans/`, `deferred/`, `lat.md/tests/**`, and
  `lat.md/.cache/**` were excluded. Also read root `README.md` and
  `CONTRIBUTING.md`.
- Verified the section-4 authorities against source: `snapshot` / `navSnapshot`
  (`engine/facade.ts:299-324`), `FarmState` (`engine/state/types.ts:358-494`),
  `assertStateInvariants` (`engine/state/invariants.ts:89`), `runTick`
  (`engine/tick.ts:72-98`), and the tool dispatcher
  (`runner/dispatcher.ts:561-580, 881-1400`).
- Scanned all of `src/farmbench/` with `grep` and two read-only Python scripts
  (kept in `/tmp`, not the repo) for assignments into state objects, array
  mutators on state-derived aliases, `delete` on state paths, and `Object.assign` /
  `Reflect.set`. Counts and representative sites are in [step-1](step-1-find-mutations.md).
- Audited canonical-omission and key-order stability in `core/canonical.ts` and
  the conditional-spread convention, in [step-3](step-3-preserve-canonical-shape.md)
  and [step-4](step-4-keep-order-stable.md).
- Audited every identity-keyed cache that depends on immutability, in
  [step-5](step-5-verify-cache-safety.md).
- Ran read-only validation: `bun run types`, `bun run golden`,
  `bun run reference:check`, `bun run cycles`, `bun run arch`, `bun run catalog`,
  the dedicated immutability/cache unit suites, and a direct probe of the
  canonical encoder. No live model provider or seed-dependent CLI command was
  invoked. See [step-6](step-6-validation.md) for captured output.

## Verdict

**Engine state is already immutability-compliant: zero in-place `FarmState` writes
were found.** 1,404 spread sites build new objects, zero direct `state.<path> = …`
assignments exist (the only two grep matches are `typeof state.notices = []` type
annotations), zero state-derived aliases are mutated, and array mutators run only
on freshly copied arrays. A dedicated deep-freeze test
(`tests/unit/engine/state-immutability.test.ts:12-56`) proves ticks never write to
their input. All identity caches — `SNAPSHOT_CACHE`, `NAV_CACHE`,
`CANONICAL_STRING_CACHE`, `OBSERVATION_CACHE` and the per-session caches — are
therefore safe today.

The audit did find one **latent canonical-shape defect class** (High): three sites
write explicit `undefined`-valued fields into state objects
(`engine/livestock-tick.ts:1175`, `engine/poultry.ts:431-432`, and a dead stub at
`engine/scheduler/zone-commit.ts:106-110`). A direct probe confirmed
`canonicalStringify({ b: undefined })` throws
`Canonical JSON does not allow values of type undefined`, so any state reaching
those branches would make `snapshot()`/`stateHash()` fail rather than merely
change a hash. Current golden and reference baselines pass, so standard-run
hashes are unchanged today. The remaining findings are defense-in-depth proposals
(freezing / regression coverage), not existing runtime bugs.

Baseline validation (all read-only): `types` **PASS**, `golden` **PASS** (5 tests,
1,460 phase hashes pinned), `reference:check` **PASS** (3 seeds), `cycles` /
`arch` / `catalog` **PASS**, immutability + cache unit suites **PASS** (10 tests).
`bun run check` is blocked at `file-size` by a git `dubious ownership` sandbox
condition (environmental); `lat check` is unavailable in this environment.

## Document index

| Step | Document | One-line status |
|---|---|---|
| 1. Find mutations | [step-1-find-mutations.md](step-1-find-mutations.md) | Zero in-place `FarmState` writes; array mutators act only on fresh copies; three `delete` sites mutate copies, not state. |
| 2. Return new state | [step-2-return-new-state.md](step-2-return-new-state.md) | 1,404 state spreads; `runTick`/`applyEffects`/tool handlers all rebuild state; scratch contexts are the one deliberate mutable exception. |
| 3. Preserve canonical shape | [step-3-preserve-canonical-shape.md](step-3-preserve-canonical-shape.md) | 124 conditional-spread sites omit absent keys, but three sites add `undefined`-valued fields that the canonical encoder rejects. |
| 4. Keep order stable | [step-4-keep-order-stable.md](step-4-keep-order-stable.md) | Object keys are sorted by `compareCodeUnits` at `canonical.ts:147`; array order is fixed by `CANONICAL_SYSTEM_ORDER` and immutable append patterns. |
| 5. Verify cache safety | [step-5-verify-cache-safety.md](step-5-verify-cache-safety.md) | Five identity-keyed caches plus two per-session caches depend on immutability; identity tests pass; no stale-value exposure found. |
| 6. Validation | [step-6-validation.md](step-6-validation.md) | types/golden/reference/cycles/arch/catalog/immutability PASS; full `check` and `lat check` blocked by environment. |
| Fixes | [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked F-01…F-06 with exact file/symbol PROPOSED rewrites, preserved key order, and evidence. |

## Cross-cutting facts (source-verified)

- `FarmState = FarmCore & Partial<ExtendedFarmSystems>` (`state/types.ts:494`);
  `FarmCore` fields are all `readonly` (`:358-377`) and absent extended keys are
  canonically omitted (`:379-482`).
- `SNAPSHOT_CACHE` and `NAV_CACHE` are `WeakMap<FarmState, …>`
  (`engine/facade.ts:34,36`); `CANONICAL_STRING_CACHE` is a `WeakMap<object, string>`
  (`core/canonical.ts:16`); `OBSERVATION_CACHE` is a `WeakMap<FarmState, …>`
  (`engine/observe.ts:56`).
- `runTick` (`engine/tick.ts:87-97`) spreads the incoming state, advances the
  clock into a new object, threads each system result into the next, and validates
  only the final object.
- `canonicalStringify` sorts object keys (`core/canonical.ts:147`) with
  `compareCodeUnits` (`:180-182`) and **rejects `undefined` values** (`:87-89`),
  so canonical omission is a correctness requirement, not just a hash-stability one.
- `tests/unit/engine/state-immutability.test.ts:22-55` deep-freezes state across
  three phase ticks and asserts structural sharing; it **PASS**es.
- `tests/golden/noop-run.test.ts:39-65` pins all 1,460 phase hashes plus the
  initial hash and final clock; `bun run golden` **PASS**es.

## Deliverable rule reminder

Documentation only. Do **not** apply `findings-and-fixes.md` to source without a
separate operator request. All "fixes" are proposals, not edits.
