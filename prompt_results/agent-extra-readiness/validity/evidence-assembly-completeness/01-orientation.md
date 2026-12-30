# 01 — Orientation

Does the agent see which evidence sections are mandatory (V1–V9 + V13), how to assemble them, and what blocks publication?

## What the docs promise (`source-verified`)

- `lat.md/validity.md#Publication gates`: "Gates V1–V9, V13 cover ...; V10–V12 are conditional", "`evaluateValidityGates` evaluates them from `ValidityEvidence`", and "A missing gate section is rendered as a failing gate, not skipped." It also says `validityReleaseReport` sets `publishable` only when every evaluated gate passes and the strict V1–V13 profile is present.
- `lat.md/validity-evidence.md#Automated evidence assembly`: `buildValidityEvidence` "simply omits absent sections"; `validityEvidenceComplete` "requires a publishable report with every mandatory gate id present by default"; `missingEvidenceSections` "names every failing gate id"; `collectAutomatedValidityEvidence` auto-fills V6/V7/V9 while V1–V5 and V8 remain opt-in.
- `lat.md/validity-evidence.md#Baselines`: supplied baseline evidence is parsed and independently recomputed before it can pass (V11 is the nightly/baseline gate).

## What the live surface actually exposes (seed `1` dispatcher probe, `runtime-probed`)

```
createRun({ seed: '1' }) -> createSession -> invokeTool('get_validity_status')
code: OK
gateIds:        ["V1","V2",...,"V13"]
strictGateIds:  ["V1","V2",...,"V13"]   (identical array)
mandatoryGateIds field: absent
publicationCommand: "farmbench validity [--profile strict|default]"
```

- `src/farmbench/tools/registry/observe.ts#get_validity_status` (lines 385–417) returns `GATE_IDS` and `STRICT_RELEASE_GATE_IDS` from `src/farmbench/validity/gate-ids.ts` (both are all 13 ids). It does not expose `MANDATORY_GATE_IDS` (`src/farmbench/validity/gates.ts:378`), which is the actual V1–V9 + V13 list.
- A registry scan (`exportToolSchemas()`) found only one tool matching `/evidence|publish|validity/`: `get_validity_status`. There is no in-season tool to assemble, inspect missing sections, or publish evidence.
- `missingMandatoryGateIds` is exported through `src/farmbench/public/ops-validity.ts#missingMandatoryGateIds`, so an external caller can derive the mandatory list as `missingMandatoryGateIds([])`, but neither the tool schema nor the docs show that call.

## Gaps

1. **Mandatory vs conditional is invisible to the agent.** `strictGateIds` equals `gateIds`; the "mandatory" list V1–V9 + V13 exists only in a non-exported constant. This contradicts the prompt's expectation that the agent sees which sections are mandatory.
2. **Publication is CLI-only.** The only next step offered is `farmbench validity [--profile strict|default]`, which an agent that only has the tool surface cannot invoke. The release input `dist/validity-evidence-input.json` is required by `scripts/release.ts:14,143-159` but has no producer and no documented schema.
3. **Docs overstate "missing renders as a failing gate".** V10–V12 are omitted from `evaluateValidityGates` entirely when absent (`gates.ts:676-690`), so an absent V12 is not rendered anywhere (see stage 5).

## Status

- Evidence class: `runtime-probed` (seed 1 dispatcher) and `source-verified`
- Outcome: partially ready — docs describe the policy, but the agent-facing readout hides the mandatory subset and offers no assembly path.
