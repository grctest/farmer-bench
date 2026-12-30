# Findings and fixes

Re-derived on 2026-12-29 from the current tree and fixed-seed `--seed 1` probes for `prompts/extra-prompts/information/13-registry-visibility-farmer.md`.

Evidence classes used: `runtime-probed` (fixed-seed 1), `source-verified`, `unit-test`. The 365-day live run was not attempted; see [verification.md](verification.md).

## Summary

| # | Severity | Finding | Evidence |
|---|---|---|---|
| 1 | Medium | Night-phase discovery advertises mutation tools (`scout_field_visit`) that reject with `PHASE_NOT_ALLOWED` | `probes/probe-night-gating.seed1.out`; `dispatcher.ts:1285` vs `registry.ts:1092` |
| 2 | Low | Placeholder helpers are off the live admission path; `placeholder: true` entries do not exist | `registry.ts:1187`, `:1142`; zero callers in `src/` |
| 3 | Low | `providerVisibleTools` is not the provider discovery authority; admission filter is duplicated | `registry.ts:1006`; discovery at `registry.ts:1101` |
| 4 | Low | `INFORMATION_DOMAIN_TOOL_NAMES` mixes an alias and omits `scout_field` | `registry.ts:222`; `probes/probe-alias-and-phase.seed1.out` |
| 5 | Info | Prompt stage-6 conflates `canonicalToolCode` with tool-name alias resolution | `tool-codes.ts:1053`; `registry.ts:974/981` |

No finding blocks `get_info_network` or `scout_field_visit` in the normal interactive loop: both are declared once, provider-visible, discovered in the text line and native schemas in morning/afternoon/evening, invoke with real `ok` envelopes, and `scout_field_visit` changes a live decision gate.

---

## 1. Night-phase discovery advertises mutation info tools that reject

**Severity:** Medium (discovery/dispatch mismatch; no provider round runs at night in the standard loop, but forced/resumed night sessions and host tool views are affected).

**Evidence (`runtime-probed`, seed 1):** `probes/probe-night-gating.seed1.out`
- forced `clock.phase = 'night'`: `availableToolsForState` / `availableTools` / native schemas all list 223 tools, including `scout_field_visit`.
- `invokeTool(session, 'scout_field_visit', …)` → `ok: false, code: PHASE_NOT_ALLOWED`.
- `invokeTool(session, 'get_info_network', {})` → `ok: true, code: OK` (read-only reads are deliberately allowed at night).

**Source:**
- `src/farmbench/tools/registry.ts#availableToolsForState` (`:1092`) filters phase and state but never checks `isInteractivePhase`.
- `src/farmbench/runner/dispatcher.ts#availableToolsForSession` (`:558`) adds only the reflection filter.
- `src/farmbench/runner/dispatcher.ts#invokeToolCore` (`:1285–1305`) rejects non-read-only calls when `!isInteractivePhase(clockPhase)` unless the call is `end_phase`/`end_day`.
- Live-caller chain: `availableToolsForState` ← `availableToolsForSession` (`dispatcher.ts:558`) ← `invokeToolCore` admission check (`dispatcher.ts:1338`) and `availableTools` (`dispatcher.ts:1759`).
- Host caller: `src/_elysia/app/src/sessions/observation.ts:5155` calls `availableToolsForState(state, state.clock.phase)` directly, so a night-state view inherits the same over-advertisement.

**Fix:** apply the same non-interactive predicate in `availableToolsForSession` so discovery matches the dispatch gate:

```ts
// src/farmbench/runner/dispatcher.ts, availableToolsForSession
import { isInteractivePhase } from '../engine/clock.ts'; // already imported at :18

function availableToolsForSession(session: ToolSession) {
  const phase = sessionPhase(session);
  let tools = availableToolsForState(session.run.state, phase);
  if (phase !== 'reflection' && !isInteractivePhase(session.run.state.clock.phase)) {
    tools = tools.filter(
      (tool) =>
        isReadOnlyTool(tool) ||
        tool.name === 'end_phase' ||
        tool.name === 'end_day',
    );
  }
  if (phase !== 'reflection') return tools;
  return tools.filter(
    (tool) =>
      tool.domain === 'memory' ||
      tool.name === 'end_day' ||
      tool.name === 'reflect' ||
      isReadOnlyTool(tool),
  );
}
```

This keeps read-only `get_info_network` advertised and callable at night, and removes `scout_field_visit` from the list exactly when the dispatcher would reject it. Add a unit test alongside `tests/unit/tools/tool-name-surface.test.ts` asserting night parity for mutating vs read-only tools.

---

## 2. Placeholder helpers are off the live admission path

**Severity:** Low (dead code / vacuous gate; no current placeholder entries).

**Evidence (`source-verified`):**
- `src/farmbench/tools/registry.ts#PLACEHOLDER_TOOL_NAMES` (`:1187`) is derived from `TOOL_REGISTRY` but has no production caller; grep finds only `tests/unit/zz-todo-v3-contracts.test.ts` and `tests/unit/providers/session-schema-parity.test.ts`.
- `src/farmbench/tools/registry.ts#nonPlaceholderTools` (`:1142`) has zero callers in `src/` or `tests/`.
- `grep 'placeholder: true' src/farmbench/tools/` returns zero entries, so `PLACEHOLDER_TOOL_NAMES` is empty.
- The actual placeholder/admission filter is `isAgentAdmitted` (`registry.ts:1000`), used by `providerVisibleTools` (`:1006`) and `availableToolsForState` (`:1101`).
- `lat.md/tool-domains.md#Registry groups` says `PLACEHOLDER_TOOL_NAMES` "pin schema identity and exclude placeholders"; the exclusion is really done by `isAgentAdmitted`.

**Fix:** choose one authority and remove the other:
- Option A (minimal): delete `nonPlaceholderTools` and move `PLACEHOLDER_TOOL_NAMES` out of the public provider path (or mark it test-only), and correct the doc sentence to reference `isAgentAdmitted`.
- Option B (wire it): use `PLACEHOLDER_TOOL_NAMES` in `providerVisibleTools`/`availableToolsForState` in addition to `isAgentAdmitted`, and add a test that registers a placeholder and verifies it is excluded from prompt, native schemas and dispatch.

---

## 3. `providerVisibleTools` is not the discovery authority

**Severity:** Low (current behaviour matches because both paths use `isAgentAdmitted`; future drift risk and doc inaccuracy).

**Evidence (`source-verified`):**
- `src/farmbench/tools/registry.ts#providerVisibleTools` (`:1006`) callers: `installRegisteredToolNames` (`:1011`), `exportToolSchemas` (`:1222`), `src/farmbench/validity/evidence.ts:509`, `src/farmbench/validity/capabilities.ts:229` and `:291`, `src/farmbench/validity/production-verifiers.ts:129`.
- Neither `availableToolsForState` (`registry.ts:1092`), `availableToolsForSession` (`dispatcher.ts:558`), `invokeToolCore` (`dispatcher.ts:1124`), nor `visibleToolNames` (`prompt.ts:335`) calls `providerVisibleTools`; they call `isAgentAdmitted` directly (`registry.ts:1101`, `:1135`; `dispatcher.ts:1189`).
- `lat.md/tools.md#Tool registry` describes placeholders hidden from providers "via providerVisibleTools", which is true for schema export but not for the live prompt/admission path.
- Probe: `providerVisibleCount: 533` (526 + 7 aliases), `registryMinusVisible: []` — behaviour is currently consistent.

**Fix:** make the pipeline single-pass and drop the duplicated predicate, e.g.
```ts
// availableToolsForState
const admitted = providerVisibleTools().filter(
  (tool) => tool.name in phaseSet && (tool.available?.(state) ?? true) /* … */,
);
```
or, if the split is intentional for performance, update `lat.md/tools.md` and add a parity test that compares the provider-visible set with the union of `availableToolsForState` across phases (an existing parity test covers `exportToolSchemas` vs `providerVisibleTools`, not discovery).

---

## 4. Information-domain priority set mixes an alias and omits `scout_field`

**Severity:** Low (hand-maintained priority list can drift; both target tools are still prioritised).

**Evidence (`runtime-probed` / `source-verified`):**
- `src/farmbench/tools/registry.ts#INFORMATION_DOMAIN_TOOL_NAMES` (`:222`) contains `request_consultation` (a `CONSULTATION_TOOL_ALIASES` alias, not in `TOOL_REGISTRY`) and does not contain `scout_field` (a callable free scouting tool declared at `src/farmbench/tools/registry/field-work.ts:708`).
- `probes/probe-alias-and-phase.seed1.out`: `infoDomainUnregistered: ["request_consultation"]`; `infoDomainNotProviderVisible: []`.
- `get_info_network` and `scout_field_visit` are the `scout`/`network` tools the prompt names; `scout_field` is the cheaper counterpart the spray alert offers first (`enablingTools: ['scout_field','scout_field_visit']` in `field-work-resistance.ts:97`).

**Fix:** derive the set from the registry rather than hand-listing:
```ts
export const INFORMATION_DOMAIN_TOOL_NAMES: ReadonlySet<string> = new Set(
  listTools()
    .filter((tool) =>
      tool.domain === 'observe' ||
      tool.name === 'get_info_network' ||
      tool.name === 'scout_field' /* and info-advice/info-value/info-economy/info-domain modules */,
    )
    .map((tool) => tool.name),
);
```
At minimum add `scout_field` and replace the alias `request_consultation` with `manage_consultation` (aliases are appended to discovery automatically, so the alias need not be in the priority list).

---

## 5. Prompt conflates `canonicalToolCode` with tool-name alias resolution

**Severity:** Info (documentation/expectation, not a runtime defect).

**Evidence (`source-verified`):**
- `src/farmbench/tools/tool-codes.ts#canonicalToolCode` (`:1053`) normalizes result codes; its only live caller is `src/farmbench/runner/dispatcher.ts:730` in `envelope`.
- Tool-name aliases are resolved by `src/farmbench/tools/registry.ts#resolveToolName` (`:981`) via `TOOL_NAME_ALIASES` (`:974`), used by `findTool` (`:1042`) and `availableToolsForState` (`:1136`).
- Probe: `canonicalToolCode('get_field_weather') === 'get_field_weather'` while `resolveToolName('get_field_weather') === 'get_field_microclimate'`.
- Alias dispatch works: `invokeTool(session, 'get_field_weather', …)` → `ok: true, code: OK`.

**Fix:** clarify the prompt/doc wording (tool-name alias → `resolveToolName`; result-code normalization → `canonicalToolCode`), and keep the existing alias tests (`tests/unit/tools/tool-name-surface.test.ts`) as the contract.

---

## Positive control (not a finding)

- `get_info_network` and `scout_field_visit` are in the 200-name `Available tools:` line in morning, afternoon and evening even though 520–522 tools are callable, because `INFORMATION_DOMAIN_TOOL_NAMES` is prioritised (`prompt.ts:335–380`). The truncation is explicitly marked `(+N more in native schemas)` and native schemas carry the exact callable set (`prompt.ts:1118`).
- Reflection gating is exact: read-only `get_info_network` stays listed/callable, mutating `scout_field_visit` is hidden and rejected.

