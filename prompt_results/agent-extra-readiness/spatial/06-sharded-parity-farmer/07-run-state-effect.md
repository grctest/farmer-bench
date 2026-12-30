# 07 — Run-state effect

## Contract from the docs

`lat.md/validity.md#Performance profile evidence`: "neither close touches run state".
`lat.md/spatial-realism.md#Parallel determinism and caching` presents both helpers as pure reductions sharing one sorted merge.

## Source

- `NightCloseInput` (`pool.ts:20`) is a plain object of `rasters`, `layers`, `herd`, `cellsPerField`, optional `fieldIds`/`herdId`/`shardCount`. There is no `FarmState` reference in either function.
- `nightCloseSync` / `nightCloseShardedInline` only read their inputs; `gridShardSum` and `herdShardSum` (`kernels.ts:27`, `:48`) are pure; `mergeGridPartials` maps into fresh objects and sorts the copy; `recombineNightClose` only computes a number.
- The **only** state write anywhere on this seam is in `applyGridTickToState`: it pushes the returned `NoticeState` into `state.notices` when the flag is on (`grid-tick.ts:1638`–`1648`). The close functions themselves are pure benchmark computations.
- The live Night close (`closeDayCell` in `spatial/kernels.ts`, driven from the tick in `grid-tick.ts`) **is** the one that mutates the canonical `qDay`/quality state; it is unrelated to the parity helpers.

## Runtime evidence (`--seed 1`)

`probes/probe-06-run-state-effect.seed1.ts` → `.out`:

```
sync.value=0.5635697212524245 sharded.value=0.5635697212524247
stateHash before=779448e90f04d10decbd77c376e4690f19b99fd2740c07cf261ab5923f7b1517
stateHash after =779448e90f04d10decbd77c376e4690f19b99fd2740c07cf261ab5923f7b1517
stateHash unchanged=true
input raster unchanged=true
input herd unchanged=true
```

(The `get_observation` payload differs only by its appended `transcript` entry for the tool call, not by farm state.)

Also note the value pair in that probe: `…4245` vs `…4247` — the two paths differ in the last bits even on a tiny 256-cell input, reinforcing 03/06.

## What works / what is broken

- **Works:** both close paths are genuinely pure; there is no hidden state mutation, no RNG draw, and no cache-dependent output. A parity comparison cannot corrupt a run and cannot be influenced by run state.
- **Not applicable / corrected framing:** there is no "stateHash across close paths" to compare (both are given the same input, neither touches state), and no worker-count knob on the public tool surface. The claim in the prompt to "drop" that framing is right: the source cannot support it.
- **Broken for an agent:** because the helpers are pure benchmark functions, the "parity check" is a property of the *kernel code*, not of the running farm. An agent never sees a state-derived parity result — the only state-touching effect is the optional notice, and that notice's input is the shape-mismatched reduction (01/F4).

## Fix

- Keep the helpers pure (that is correct) but fix the documentation wording: the parity result says nothing about the live run state; describe it as a kernel-level equivalence check over a synthetic raster, not a Night-close guarantee.
- If the intent is to guarantee the *live* Night close is worker-count independent, the sharded path must actually drive `applyGridTickToState` (or the tick must be made shard-capable) and a state-level hash (`stateHash`) must be captured before/after a sharded tick — currently no code does that.
