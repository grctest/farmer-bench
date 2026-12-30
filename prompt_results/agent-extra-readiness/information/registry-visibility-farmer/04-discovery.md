# 04 — Discovery

## Question

Does the agent's `Available tools:` line and native schemas list exactly the callable tools?

## Contract

- `lat.md/public-api.md#Tool envelopes` — every envelope carries `status`, `code`, `availableTools` and phase/budget fields.
- `lat.md/tools.md#Observations` — the provider loop rebuilds the observation each round and trims to the context window; the prompt is the agent's view of the world.
- `lat.md/tool-domains.md#Registry groups` — `toolsForPhase` exposes the assembled registry; `availableToolsForState` is the state filter.

## Source trace

| Symbol | Location | Behaviour |
|---|---|---|
| `visibleToolNames` | `src/farmbench/providers/prompt.ts:335` | orders alert/deadline/notice enabling tools first, then `EXPANSION_TOOL_NAMES` + `INFORMATION_DOMAIN_TOOL_NAMES`, then the rest; slices to `MAX_PROMPT_TOOL_NAMES` (200) |
| `buildDayPrompt` | `src/farmbench/providers/prompt.ts:511` | renders the `Available tools:` line from `visibleToolNames` with a `(+N more in native schemas)` marker |
| `Available tools:` line | `src/farmbench/providers/prompt.ts:665` | emitted text prompt line |
| `providerToolsForSession` | `src/farmbench/providers/prompt.ts:1118` | returns native schemas filtered by `availableTools(session)` from `exportToolSchemas()` |
| `INFORMATION_DOMAIN_TOOL_NAMES` | `src/farmbench/tools/registry.ts:222` | priority names so the 200-name slice cannot hide discovery tools |
| `envelope.availableTools` | `src/farmbench/runner/dispatcher.ts:758` | every tool response publishes the live callable name list |

`get_info_network` is explicitly in `INFORMATION_DOMAIN_TOOL_NAMES`; `scout_field_visit` is included via the `infoEconomyToolEntries` spread at `registry.ts:224`.

## Probe evidence (`runtime-probed`, seed 1)

`probes/probe-registry-visibility.seed1.out`:

| Phase | text line has `get_info_network` | text line has `scout_field_visit` | native schemas have both | `Available tools:` names | session tool count |
|---|---|---|---|---|---|
| morning | true | true | true | 200 | 520 |
| afternoon | true | true | true | 200 | 520 |
| evening | true | true | true | 200 | 522 |
| reflection | true | false | network only | 200 (cap) | n/a |

- `get_observation` envelope: `ok: true`, `code: OK`, `availableTools` includes both tools and count 520 (`probes/probe-decision-effect.seed1.out`).
- `availableToolsForState` set equals the session's `availableTools` set in all three interactive phases (`availableSetEqualsSession: true`).
- The native schema list is the exact callable set (filtered by `availableTools`, `prompt.ts:1122`).

## What works

- Both target information tools are guaranteed to appear in the text `Available tools:` line in morning, afternoon and evening because they are in `INFORMATION_DOMAIN_TOOL_NAMES`.
- Native schemas are exactly the callable set (`providerToolsForSession` filters `exportToolSchemas()` by `availableTools(session)`), so a native-tool-calling model gets exact parity.
- The `get_observation` envelope's `availableTools` field matches discovery.

## What is broken or missing

- The text line is capped at 200 names while 520–522 tools are callable. It does not list "exactly" the callable tools for a text-only caller; the truncation is disclosed as `(+N more in native schemas)` and the target information tools are priority names. This is a documented tradeoff, not a defect for this lens, but it remains a discoverability ceiling for non-prioritised tools.
- **Finding 4 (Low):** `INFORMATION_DOMAIN_TOOL_NAMES` mixes an alias (`request_consultation`, not in `TOOL_REGISTRY`) with canonical names and omits `scout_field`, a callable scouting information tool in `field_work`. The priority set is hand-maintained and can drift from the registry. See [findings-and-fixes.md](findings-and-fixes.md#4-information-domain-priority-set-mixes-an-alias-and-omits-scout-field).

## Evidence classes

`source-verified`: prompt line builder, native-schema filter, priority set.
`runtime-probed`: seed-1 prompt/native/envelope membership across M/A/E and reflection.
`unit-test`: `tool-name-surface.test.ts` asserts information-domain tools survive the 200-name slice.

