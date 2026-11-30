# Counterfactual Probe Design — F-CE-04 / F-SF-05 (proposal, not executed)

Status: proposal only. No probe was run, no provider was touched, and no
runtime behavior changes. The pure scaffolding in
`src/farmbench/engine/frost-pocket-math.ts` (with tripwires in
`tests/unit/consequence-counterfactual-scaffolding.test.ts`) exists so this
design can be reviewed without executing it.

## F-CE-04: frost-pocket `realism_v1` counterfactual under `runLensCounterfactual`

Goal: decide whether the early hybrid's frost escape pays after full costs.

- Arms (fixed seed, same frost event): `corn` planted at its calibrated window
  vs `corn_early` planted in its catalog optimum (Apr 15–May 5), both run
  through an identical frost-pocket night on a `realism_v1` zoned field.
- Metric: payable yield delta = retained-share gap × reference yield × acres,
  priced at the catalog 460¢/bu spot basis (confidence low), minus the seed
  cost gap. Use `frostPocketPayableDeltaCents` for the arithmetic so shares
  clamp to [0,1] and cash stays integer cents.
- Pass criterion: the on-time hybrid retains a payable advantage while a late
  hybrid that forfeited the escape shows a loss with no phantom premium.
- Authorization needed: a seeded `realism_v1` frost-pocket lens does not exist
  yet; adding one touches the runner lens set and needs explicit approval.
  Until then the economics stay provisional and unprofitable-flagged.

## F-SF-05: zone-level frost / leaf-wetness head-rot probe

Goal: decide whether zone-level frost injury and leaf-wetness-driven head rot
persist in realism state before claiming sunflower head-rot coverage.

- Probe: authorized `realism_v1` run with per-zone frost injury plus
  `leafWetnessHours` accumulation past the 15-hour fallback threshold (the
  `?? 15` used by the harvest completion path when a profile publishes none).
  Use `headRotPressureShare` only as the probe's readout ramp (provisional
  shape, never settlement).
- Pass criterion: zone-level frost injury persists in realism state and the
  wettest zones read strictly higher pressure than dry zones on the same seed.
- Authorization needed: grid/zone frost seams were never probed; running the
  probe consumes providers and needs explicit approval. The `standard`
  verdict stays "not re-probed, never runtime-success" until then.
