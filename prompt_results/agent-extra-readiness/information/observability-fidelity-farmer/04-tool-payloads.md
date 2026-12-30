# 04 — Tool payloads

## Scope

Do tool results and payloads carry the same values at every fidelity level?

## Runtime evidence (seed 1)

`probes/probe-02-tool-payloads.seed1.ts`
(`probe-02-tool-payloads.seed1.out`) called nine representative read tools
through the public dispatcher at all four levels, then compared payload
hashes, soil-water/health values and post-read state hashes. It also recorded
whether the payload contains an `observability` metadata block.

| Tool | `full` vs non-full | `observability` block | Noisy value note |
|---|---|---|---|
| `get_observation` | differs at every non-full level | yes (`level`, 64-char `reportKey`, notes) | soil water 134.44 vs canonical 140; herd health 97.9 vs 100 |
| `get_field_status` | differs at every non-full level | yes | soil water **147.75** (different from `get_observation`'s 134.44) |
| `get_herd_status` | differs at every non-full level | yes | health **98.82** (different from `get_observation`'s 97.9) |
| `get_fields` | differs (metadata block; values unchanged on seed 1) | yes | — |
| `get_finance` | differs (metadata block only) | yes | — |
| `get_inventory` | differs (metadata block only) | yes | — |
| `get_market_prices` | differs (metadata block only) | yes | — |
| `get_work_orders` | differs (metadata block only) | yes | — |
| `get_nav_breakdown` | differs (metadata block only) | yes | — |

The canonical state hash after every read was identical at all four levels
(`05f4e207…`), so read projection does not mutate state.

Write-tool payloads are not projected: `probes/probe-03-round-trip.seed1.out`
shows identical data hashes for `order_input`, `end_phase` and `end_day` at
all four levels with no `observability` block.

## Live caller chain

- `src/farmbench/runner/dispatcher.ts#invokeTool` calls
  `runner/dispatcher-transcript.ts#observationWithSessionContext` after the
  handler returns.
- For `get_observation`, it calls `applyObservability` (line 364).
- For every other read-only tool, it calls `applyAgentObservability` (line
  345). `isReadOnlyTool` treats `get_*` names as read-only unless explicitly
  `readOnly: false`.
- `boundToolResultData` then truncates the projected payload.
- `lat.md/providers.md#Fidelity and perturbation` documents this as
  "`applyAgentObservability` projects arbitrary read-tool data through the same
  policy, applied only to reads by the dispatcher".

## What works

- Read-tool projection never mutates canonical state; `stateHash` is identical
  after reads across all levels.
- Write-tool payloads are identical across levels.
- The eight `stateHash`/`navBasis` values on `get_observation` remain
  canonical and comparable.

## What is broken or missing

1. **Every read payload changes with fidelity and carries fidelity metadata**
   (`level`, `reportKey`). If the contract is "fidelity edits only the prompt
   view and never tool payloads" (the prompt's stated lens), this is a direct
   violation (H3).
2. **Cross-tool value disagreement at noisy** (H1): the same canonical field
   water (140) becomes 134.44 via `get_observation` and 147.75 via
   `get_field_status`; the same herd health (100) becomes 97.9 and 98.82.
3. **Noisy magnitude units are wrong for absolute metrics** (H1): the read
   projection applies `× (1 + noise)` to `healthPct` and `soilTemperatureC`,
   producing invalid values (−199.74…399.74 and 0.02…39.98 °C in
   `probe-06-noise-magnitudes.seed1.out`).
4. **The metadata leak is not necessary for the agent to work**: the same
   level is already available as provenance in the run record; the agent
   cannot act on `reportKey` (M3).
5. **`missing` doesn't fully hide records**: dependent slices and alerts still
   reference omitted fields/herds (H2, see 05).

## Fix

- Decide the contract: either return canonical read payloads and apply
  fidelity only in `buildDayPrompt` (prompt view), or document read-tool
  projection as the supported behavior and fix the consistency issues.
- If keeping projection: unify the noisy transform with `applyObservability`,
  use additive bands for absolute metrics, clamp `healthPct`, and use one
  draw key per entity so all tools agree.
- Remove the `observability` metadata block from tool payloads (or make it
  opt-in) and rely on run provenance for grouping.
- Add a dispatcher test that asserts identical read values across all four
  levels if the prompt-view-only contract is chosen.

## Evidence / status

- Probes: `probes/probe-02-tool-payloads.seed1.out`,
  `probes/probe-06-noise-magnitudes.seed1.out`,
  `probes/probe-03-round-trip.seed1.out`.
- **Status: FAIL (H1, H3).**
