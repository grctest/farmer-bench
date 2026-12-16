# Stage 4 — Hash neutrality

Question: comparing stateHash with and without an explicit spatial override equal to the defaults, does the override alone change the hash?

## What works

- **source-verified** the explicit-default override produces the identical `RunConfigState`
  object content (stage 3), which `applyRunConfigToState` writes into `FarmState.runConfig`
  identically; canonical serialization sorts keys, so the same content hashes the same
  (`core/canonical.ts#canonicalHash`), and `facade.ts#stateHash` uses it.
- **source-verified** no other field depends on *how* the value was supplied (there is no "explicit" marker in state).

## Gaps

- Neutrality is structural, not asserted: no committed test hashes two runs with implicit vs explicit-default spatial config and asserts equality.

## Fix

- Add the two-run hash equality test at the facade level with a fixed seed, plus the NAV comparison for stage 7.
