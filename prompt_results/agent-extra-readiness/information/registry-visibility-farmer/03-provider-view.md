# 03 — Provider view

## Question

Does `providerVisibleTools` hide only gated placeholders, not usable info tools?

## Contract

- `lat.md/tools.md#Tool registry` — `providerVisibleTools` hides gated placeholders from providers; `exportToolSchemas` projects the provider-facing schema view.
- `lat.md/tool-domains.md#Registry groups` — `PLACEHOLDER_TOOL_NAMES` pins schema identity and excludes placeholders.
- `lat.md/public-api.md#Tool envelopes` — provider responses are discriminated `ok`/`failed` envelopes; the visible tool surface is the one the provider can act on.

## Source trace

| Symbol | Location | Behaviour |
|---|---|---|
| `isAgentAdmitted` | `src/farmbench/tools/registry.ts:1000` | `placeholder !== true && agentSafe !== false` |
| `providerVisibleTools` | `src/farmbench/tools/registry.ts:1006` | `[...TOOL_REGISTRY, ...ALIAS_TOOL_ENTRIES].filter(isAgentAdmitted)` |
| `exportToolSchemas` | `src/farmbench/tools/registry.ts:1208` | caches `providerVisibleTools()` as schema descriptors (`:1222`) |
| `PLACEHOLDER_TOOL_NAMES` | `src/farmbench/tools/registry.ts:1187` | derived set of `placeholder === true` names |
| `nonPlaceholderTools` | `src/farmbench/tools/registry.ts:1142` | `TOOL_REGISTRY.filter(tool => tool.placeholder !== true)` |

### Live callers (source-verified)

- `providerVisibleTools()` is called by `installRegisteredToolNames` (`registry.ts:1011`), `exportToolSchemas` (`registry.ts:1222`), and validity evidence/verifiers: `src/farmbench/validity/evidence.ts:509`, `src/farmbench/validity/capabilities.ts:229` and `:291`, `src/farmbench/validity/production-verifiers.ts:129`.
- `providerVisibleTools()` is **not** called by `availableToolsForState`, `availableToolsForSession`, `invokeToolCore`, or `visibleToolNames`. Discovery re-applies the same `isAgentAdmitted` predicate directly at `registry.ts:1101` and `registry.ts:1135`.
- `PLACEHOLDER_TOOL_NAMES` has **no production caller**; its only consumers are `tests/unit/zz-todo-v3-contracts.test.ts` and `tests/unit/providers/session-schema-parity.test.ts`.
- `nonPlaceholderTools` has **no caller** anywhere in `src/` or `tests/`.

## Probe evidence (`runtime-probed`, seed 1)

`probes/probe-alias-and-phase.seed1.out`:

- `providerVisibleCount: 533`, `registryCount: 526`, `aliasCount: 7`.
- `placeholders: 0`.
- `registryMinusVisible: []` — no registered tool is filtered out.
- `infoDomainNotProviderVisible: []` — every information-domain name that exists is provider-visible.
- `get_info_network` and `scout_field_visit` are both in `INFORMATION_DOMAIN_TOOL_NAMES` and in the provider-visible set.

There are also no `agentSafe: false` entries anywhere in `src/farmbench/tools/`, so the provider filter currently excludes nothing.

## What works

- `providerVisibleTools` never hides a usable information tool: both target tools are present, and no registered tool is missing from the provider view.
- The admission predicate is the same one the dispatcher uses, so provider schema export and dispatch agree today.

## What is broken or missing

- **Finding 2 (Low):** `PLACEHOLDER_TOOL_NAMES` is effectively dead in production (`placeholder: true` entries do not exist), and `nonPlaceholderTools` has zero callers. The documented "placeholder exclusion" is actually implemented by `isAgentAdmitted`. See [findings-and-fixes.md](findings-and-fixes.md#2-placeholder-helpers-are-off-the-live-admission-path).
- **Finding 3 (Low):** `providerVisibleTools` is not the discovery authority; `availableToolsForState` duplicates the admission filter. The docs say placeholders are hidden from providers "via providerVisibleTools" (`lat.md/tools.md`), but the prompt/dispatcher path never calls it. It works only because both functions call the same `isAgentAdmitted`. See [findings-and-fixes.md](findings-and-fixes.md#3-provider-visible-tools-is-not-the-discovery-authority).

## Evidence classes

`source-verified`: call sites above.
`runtime-probed`: set counts and membership from the seed-1 probe.

