# 4. Hash neutrality

Goal: compare `stateHash` with and without an explicit spatial override equal
to the defaults; does the override alone change the hash?

## Result: PASS for the equality claim

Seed 1, same catalog, same seed, explicit override
`spatial: { cellM: 1, zonesEnabled: true, gridEnabled: true }`:

| Point | Default hash | Explicit-equal hash | Equal? |
|---|---|---|---|
| Opening | `779448e9…b1517` | `779448e9…b1517` | yes |
| After 16 phases | `d15a5da6…12a58` | `d15a5da6…12a58` | yes |
| After 40 phases | `54cd5724…01746` | `54cd5724…01746` | yes |

The opening NAV was `22137700` in both runs; the 40-phase NAV was `22055442`
in both. Every state field and the config stamp are byte-identical, because
`resolveSpatialConfig` produces the same object when the override equals the
defaults and `state.runConfig` serializes in the same key order.

## What this does and does not prove

- It proves the harness's "pass the defaults explicitly" path is a true
  no-op: `createRun` → `resolveRunConfig` → `applyRunConfigToState` does not
  reorder keys, add metadata, or spawn extra systems.
- It does **not** prove that explicit *flags* are neutral in general. Any
  non-default spatial override changes `state.runConfig` and therefore changes
  `stateHash` even though physics does not change:
  - `gridEnabled:false` at 40 phases:
    `c771b8e1…85ed9` vs default `54cd5724…01746`, NAV both `22055442`.
  - `cellM:5` at 16 phases: `0bcd6e62…7594`, NAV equal.
  - `zonesEnabled:false` at 16 phases: `ea4374c1…ae60d`, NAV equal.
- So "explicit standard flags do not change stateHash" holds only when the
  flags equal the defaults; the code has no mechanism making a *changed* flag
  hash-neutral, and more importantly the changed flag is not physically live
  (see stage 5).

## Fix

- The hash equality for equal-default overrides needs no fix.
- To make "flags are hash-neutral only when they are no-ops" a real guarantee,
  either force `resolveSpatialConfig` to `SPATIAL_DEFAULTS` or delete the
  config surface. Storing arbitrary flags in the hashed state is what creates
  hash drift with zero physical effect.
