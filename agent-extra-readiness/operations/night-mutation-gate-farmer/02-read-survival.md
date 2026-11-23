# Stage 2 — Read survival

## Question

Do observation/read tools still return state during Night?

## Intended contract (docs)

`lat.md/simulation.md#Phase clock` states that "read-only reads, `dry_run` previews … and phase-advance tools remain callable" during Night. `lat.md/tool-domains.md#Result codes` and `lat.md/error-model.md#Tool result codes` define the canonical status mapping so a rejected call is distinguishable from a successful read. `lat.md/tools.md#Observations` says reads expose farm truth without leaking internals.

## What works

- Every read family probed at `night:d1:t3` succeeded: `get_observation`, `get_inventory`, `get_finance`, `get_fields`, `project_cash_flow` all returned `ok:true, code:'OK'`. `project_cash_flow` is the only `readOnly:true` tool not named `get_*`, and it is correctly exempted by the gate's `tool.readOnly === true` branch.
- A sweep of all **142** `isReadOnlyTool` tools (`141` `get_*` + `project_cash_flow`) at Night returned 130 `OK` with the remainder being legitimate domain/validation rejections (`VALIDATION_ERROR` 4, `UNKNOWN_FIELD` 2, `NOT_FOUND` 3, `INVALID_FORECAST_WINDOW`, `UNKNOWN_POLICY`, `CONTRACTOR_UNAVAILABLE` 1 each). **No readOnly tool mutated state** (`mutatingReadOnlyTools: []`) — so the gate's read exemption cannot be abused by a mislabelled read tool in the current tree.
- The exemption is structural, not incidental: `src/farmbench/runner/dispatcher.ts#invokeToolCore:1001-1022` checks `tool.readOnly !== true && !name.startsWith('get_')`, and `src/farmbench/tools/registry-types.ts#isReadOnlyTool:103-105` defines the same predicate used by `toolViewFor` (`registry.ts:529`). The registry scan found 0 `get_*` tools that are not read-only, so the naming proxy currently matches the flag.

## What is broken or missing for an AI agent

- **Read survival is true but it is not a distinct Night capability.** The same reads are callable in every phase (`phase:'*'`), so the documented "reads survive Night" guarantee adds no Night-specific behavior. A forced-Night agent can observe, but its observation is a snapshot of a tick whose settlement already ran during the preceding evening `end_phase` (see [08-evidence-and-settlement.md](08-evidence-and-settlement.md)).
- **All 142 readOnly tools are advertised in the Night menu alongside 36 mutators**, so the agent must discover by rejection which reads are usable; there is no `nightReadTools` or analogous view in `buildObservation`.

## Fix

1. Keep the read exemption, but replace the `name.startsWith('get_')` proxy with `isReadOnlyTool(tool)` imported from `registry-types.ts` at `src/farmbench/runner/dispatcher.ts:1005`, so orientation and gating share one predicate.
2. Add a compact `allowedActions` hint to the Night observation listing the read/phase-advance tools actually callable, so an agent does not have to brute-force the 36 refused mutators.
3. Add a regression test that every tool advertised by `availableTools(nightSession)` with `readOnly === false` is rejected by `invokeToolCore` (parity between menu and gate).

## Evidence citations

`src/farmbench/runner/dispatcher.ts#invokeToolCore:1001-1022`; `src/farmbench/tools/registry-types.ts#isReadOnlyTool:103-105`; `src/farmbench/tools/registry.ts#toolViewFor:515-533`; probes `probe.out` (`gateProbes.reads`) and `probe-extra.out` (`readOnlyAtNight`).
