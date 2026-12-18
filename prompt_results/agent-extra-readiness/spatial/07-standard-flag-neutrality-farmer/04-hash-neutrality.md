# Stage 4 — Hash neutrality

Question: compare `stateHash` with and without an explicit spatial override equal to the defaults;
does the override alone change the hash?

## Verdict

**Equal-to-default override is hash-neutral by construction; non-default overrides are
hash-affecting but physically inert.** The neutrality is structural, not test-pinned.

## What works (source-verified)

- Stage 3 shows the equal-to-default override produces an identical `RunConfigState`.
  `src/farmbench/engine/run-config.ts#applyRunConfigToState` (lines 405–468) stamps that config
  into `FarmState.runConfig` at line 466; there is no "was explicit" bit in state.
- `src/farmbench/engine/facade.ts#stateHash` (lines 443–445) is
  `canonicalHash(state)`; `src/farmbench/core/canonical.ts#canonicalHash` sorts keys by UTF-16
  code units and omits absent keys, so identical state content hashes identically. Same content
  in → same hash out.
- `src/farmbench/engine/facade.ts#snapshot` (lines 431–439) publishes
  `{ clock, stateHash, navCents, navBasis }`; tool envelopes also carry `stateHash`. So the agent
  can compare hashes between two seeded runs.
- Session nuance (documented, not a defect): `src/farmbench/runner/dispatcher.ts#createSession`
  (lines 418–426) calls `enableMarketRhythm`, so a session-backed standard state hashes differently
  from a raw `createRun` state. Both legs of an implicit-vs-explicit comparison go through the
  session, so the delta is still only the `runConfig` stamp. `lat.md/design-decisions.md#Immutable
  state` discloses this seam.

## What is broken or missing

- **No committed test hashes two runs with implicit defaults vs explicit-default spatial config
  and asserts equality.** `tests/unit/consequence-single-mode-determinism.test.ts:85–110` asserts
  replay identity across the same seed and cross-seed divergence, and pins the default config
  content, but never drives `createRun({ spatial: SPATIAL_DEFAULTS, seed })`.
- **The converse is the real defect:** any non-default spatial value is written into hashed state
  (`applyRunConfigToState:466`) even though it never changes the physical state (Stage 5). A
  `gridEnabled: false` run therefore has a different `stateHash` from the default run with the
  same seed and identical NAV — hash drift with no physical cause. See
  `findings-and-fixes.md#F1` and `#F2`.
- **Other explicit flags are hash-affecting by design.** `src/farmbench/cli/commands/run.ts:182–196`
  builds a `strictFlags` object; `createRun` forwards it (`cli/commands/run.ts:124`) into
  `resolveRunConfig`, which emits those keys (`run-config.ts:266–281`), and the CLI additionally
  stamps them via `transformState` (`cli/commands/run.ts:282–294`). Those flags change hashed
  config and are documented opt-ins — so "explicit flags are hash-neutral" is only true for the
  spatial selection equal to defaults, not for every explicit flag. The agent should not conclude
  that all flags are neutral.

## Fix

- Add a fixed-seed (e.g. `--seed 1`) two-run test:
  `createRun({ seed: '1' })` vs `createRun({ seed: '1', spatial: SPATIAL_DEFAULTS })`, assert
  `stateHash(after equal number of `endPhase` ticks)` equality and NAV equality.
- Remove the inert spatial flags from hashed state OR make them live (Stage 5), so a differing
  hash always corresponds to a differing physical truth.
- Document in `lat.md/design-decisions.md` that neutral flags are only those whose explicit value
  equals `SPATIAL_DEFAULTS`; strict/opt-in flags are intentionally hash-affecting.

## Evidence

**source-verified** — `facade.ts#stateHash`/`#snapshot`, `core/canonical.ts#canonicalHash`,
`run-config.ts#applyRunConfigToState`, `dispatcher.ts#createSession`, CLI strict-flag chain. No
runtime probe was run; equality is inferred from canonical serialization of identical content.
