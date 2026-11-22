# Stage 1 — Orientation

## Intended contract (design docs)

- `lat.md/design-decisions.md#Evidence over claims`: "Publication requires collected artifacts, not prose assertions." It points to `src/farmbench/validity/gates.ts#evaluateValidityGates` consuming `src/farmbench/validity/gates.ts#ValidityEvidence`, with `METHODOLOGY_CHECKS` tying claims to executable checks.
- `lat.md/validity.md#Publication gates`: V1–V9 cover horizon, fairness, outcomes, archives, golden coverage, reference policy, exploits, dominance, calibration, security; `validityReleaseReport` turns results into a publish/no-publish decision with evidence text.
- `lat.md/validity-evidence.md#Capabilities and disclosure`: `assertSeedDisclosure` and `assertFairnessSettings` are said to "enforce fairness reporting"; `buildSeedDisclosure` plus `promptParityGate` "build and check seed commitments and prompt parity".
- `lat.md/tools.md#Observations`: `buildObservation` is supposed to project the farm truth the agent sees; `lat.md/tool-domains.md#Schema fallbacks` says fallback schemas expose handler arguments so a native tool-caller can act.
- `lat.md/providers.md#Fidelity and perturbation`: "Observability and perturbation change what the model sees, never canonical state. Stance is a prompt-only conduct label, keeping fairness evidence explicit in validity#Publication gates."

So the intended orientation is: an agent should be able to see which knobs alter its observation and that each is pinned by evidence before it acts.

## What the agent actually sees (live `--seed 1` dispatcher probe)

Probe: `bun fairness-probe.ts` → `createRun({ seed: '1' })` → `createSession(run)` → `invokeTool(session, 'get_observation', {})`.

```
OBS_OK true
OBS_KEYS yearIndex,day,phase,tick,date,cashCents,opportunities,domains,capacity,
  allowExternalLabor,crewHired,crewHint,fieldCount,workOrderCount,noticeCount,
  notices,workOrderIds,cashFlow,pendingInputs,finance,fields,herds,reputation,
  marketReport,contractor,readiness,tax,workOrders,alerts,deadlines,activity,rumours
OBS_OBSERVABILITY null
TOOLS_morning 390  TOOLS_afternoon 390  TOOLS_evening 392  TOOLS_night 164
```

The observation contains **no** `seed`, `difficulty`, `observability`, `stance`, `perturbation`, `inspectionProbability`, `rulesHash`, `catalogHash`, or fairness-evidence view. Only `Observation.observability` exists in the type (`src/farmbench/engine/observe.ts:607-611`), and it is `undefined` at the canonical `full` level — exactly when the agent would need to confirm "full" was pinned. The public CLI does expose the knobs as operator flags (`--seed`, `--observability`, `--perturbation`, `--ruleset`, `--cellM`, `--livestock-detail`, confirmed by `bun src/farmbench/cli.ts --help`), and a read-only `get_run_config` tool exists (`src/farmbench/tools/registry/foundation.ts:135`), but the observation/opportunities list never names it. The capability cheat-sheet described in `lat.md/providers.md#Session loop` covers work orders, selling, and reflection — not fairness settings.

`src/farmbench/tools/input-schema-fallbacks.ts:1-12` supplies closed argument keys for tool calls; it has no seed/fairness/config keys because no such agent tool takes them. So the schema-fallback surface is healthy for action arguments but silent on fairness knobs.

## Verdict

- **Works:** the public CLI surfaces the knob flags; the dispatcher exposes 390+ registered tools per interactive phase; `createRun({seed:'1'})` is seed-addressable and the observation projects real state.
- **Broken for an agent:** orientation is operator-only. A model playing the season cannot observe or verify the very knobs fairness evidence is supposed to pin. No opportunity or observation field points at `get_run_config` or at any fairness/seed-disclosure view.
- **Fix (file/symbol):** add a bounded `runKnobs`/`fairness` view to `src/farmbench/engine/observe.ts#buildObservation` containing the already-computed provenance values (ruleset, difficulty, observability, perturbation, stance, catalog hash, seed commitment — never the seed), and add `get_run_config` to `src/farmbench/engine/profit-opportunities.ts#visibleProfitOpportunities` so a text-only agent is told the tool exists. Keep the seed itself hidden per `lat.md/validity-evidence.md#Capabilities and disclosure`.
- **Evidence chain:** `buildObservation` (observe.ts:444,607) ← `createSession`/`invokeTool` (dispatcher.ts) ← seed-1 probe `OBS_KEYS`/`OBS_OBSERVABILITY null`; `src/farmbench/tools/registry/foundation.ts:135`.
