# 01 — Orientation

**Stage question:** read the baselines doc; does the agent see which committed seed defines each baseline?

## Documented intent

- `lat.md/validity-evidence.md#Baselines`: "Operator and heuristic baselines establish that the benchmark is beatable but not trivial." It names `runOperatorBaselines`, `heuristicBeatsBaseline`, `compareBaselines`, `evaluateBaselineReleaseGate`, `parseBaselineGateInput` and `evaluateRecomputedBaselineReleaseGate`, and says supplied evidence is "independently recomputed … before it can pass".
- `lat.md/validity.md#Publication and validity`: "Release decisions now require independently verified evidence rather than self-attested values."
- `lat.md/validity.md#Publication gates` defines V11 as "Nightly harness and baseline".
- `lat.md/tools.md#Observations` defines what an agent sees: fields, herds, work orders, alerts, deadlines, notices, opportunities and `readiness` — nothing about baselines.

## What the agent can see

| Surface | Baseline content | Evidence |
|---|---|---|
| `get_validity_status` tool | gate ids, strict profile, schema-rollout, authority-liveness, catalog-provenance; **no baseline gate, no committed seed, no recompute state** | `src/farmbench/tools/registry/observe.ts:385-420` (`runtime-probed` by reading the returned data keys) |
| `buildObservation` | no baseline field anywhere in the `Observation` shape | `src/farmbench/engine/observe.ts:5509` and search for `baseline` in `observe.ts` returns only `cropUptakeBaseline` |
| `get_human_baselines` | unrelated non-scoring human curriculum cohorts | `src/farmbench/tools/registry/advanced-systems.ts:3041` |
| Dashboard `baseline-evidence` | renders the committed claim as `not-recomputed`, seeds only as digests | `src/_elysia/app/src/baseline-evidence.ts:26-43,118-130` |
| `lat.md/validity-evidence.md` | does **not** name the seed, the drivers (`null`, `cash_out`, `survivalist`) or the horizon for the operator baselines | full text of `#Baselines` |

## The committed seed

Only the source constant identifies it:
`src/farmbench/validity/baselines.ts:110-133` — `COMMITTED_BASELINE_GATE_INPUT` hardcodes `driverId: 'null'` and `'cash_out'` with `seed: '1'`, and `survivalistNavBySeed: { '1': 15_075_711 }`. No committed JSON artifact exists: the emitter's default output path `docs/reference/committed-baselines.json` (`scripts/baseline-emit.ts:15-21`) is absent from the tree.

## Verdict for this stage

- **Works:** an operator reading docs + source can find the seed and drivers.
- **Broken for an agent:** the seed is not documented, and no tool returns it. The only agent-visible validity tool (`get_validity_status`) omits the baseline gate entirely, so the agent cannot orient on "which committed seed defines each baseline" before it acts.
- **Fix:** add a `baseline` block to `get_validity_status` (`src/farmbench/tools/registry/observe.ts:396`) with `{ driverId, seedDigest, suppliedNav, suppliedHash, state: 'not-recomputed' | 'verified' | 'mismatch' }` sourced from the same projection that `src/_elysia/app/src/baseline-evidence.ts#buildBaselineEvidence` already computes; name seed `1`, the drivers and the 365-day horizon in `lat.md/validity-evidence.md#Baselines`.

