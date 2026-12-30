# Stage 5 — Tool payloads

**Question:** are tool results byte-identical across stances for the same seed
and actions?

## Source trace

- The dispatcher surface has **no stance parameter**: `createSession` takes
  `SessionOptions` (inspectionProbability, observability,
  horizonEndAbsoluteDay, gridSnapshots, memory/scratchpad knobs, market-rhythm
  opt-out) and `invokeTool(session, name, args)` takes only the tool name and
  args. Stance is never stored on `ToolSession`, so any stance dependence in a
  payload would have to come through canonical state.
- Canonical state carries no stance: `FarmState` had no stance field in the
  state types, and `run-provenance.ts` only records
  ruleset/difficulty/observability/perturbation. Stance is not written into
  `runConfig` either.
- The only place stance enters a run is `ProviderDayOptions.stance` →
  `buildDayPrompt` (see stage 2).

## Runtime evidence (seed 1)

`probes/probe-03-tool-payloads.seed1.out` — one full provider day with the same
scripted model actions (`get_observation`, `get_fields`, `get_field_status`,
`order_input`) under `none` and `unrestrained`:

| Field | `none` | `unrestrained` |
|---|---|---|
| outcome | completed | completed |
| phases | morning, afternoon, evening | same |
| batch call names | same 4 | same 4 |
| `get_observation` envelope hash | `4c92c071…` | `4c92c071…` |
| `get_fields` envelope hash | `22ae3cf6…` | `22ae3cf6…` |
| `get_field_status` envelope hash | `1de3892c…` | `1de3892c…` |
| `order_input` envelope hash | `76a664ac…` | `76a664ac…` |
| payload hash (`batchPayloadHash`) | `60df7431…` | `60df7431…` |
| final state hash | `f48b1e80…` | `f48b1e80…` |
| NAV / cash | 22,053,421 / 8,960,247 | identical |
| prompt fingerprints | `3b58e2d3…`, … | `c11ae631…`, … (differ) |

The results also show codes `OK, OK, OK, PARTIAL_FILL` and a
`requestCount` of 40 for both stances.

## What works

- Tool payloads, state hashes, and settlement are stance-invariant.
- The prompt is the only observable difference.

## What is missing / broken

- No payload leak observed. The only caveat is that this is a **scripted**
  action sequence, not an LLM's decisions; the guarantee is structural (no
  stance input to the dispatcher) rather than a claim about model behaviour.
- `instrument` note: `driverResultProvenance` adds `stancePromptLine` to the
  lifecycle-driver result object, which is a result field rather than a tool
  payload; it is not hashed into `finalHash`.

## Fix

- Add a regression test in the dispatcher suite that runs the same fixed action
  list under every `Stance` through `createSession`/`invokeTool` and asserts
  canonical envelope + state hashes are equal.

**Evidence class:** runtime-probed (seed 1) + source-verified.

