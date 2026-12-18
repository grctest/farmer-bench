# Registry-visibility farmer — agent-extra-readiness audit

**Lens (from `prompts/extra-prompts/information/13-registry-visibility-farmer.md`):** phase/state gating hides unusable information tools from the provider while the registry still declares them. Persona: an AI agent running a fixed-seed (`--seed 1`) 365-day season through the public tool surface, no live model provider.

**Verdict: READY-WITH-GAPS.** The two named information tools (`get_info_network`, `scout_field_visit`) are declared once, admitted by state gating, and surfaced by both discovery channels (text `Available tools:` line and native schemas), and they return real `ok`/state-mutating envelopes in the interactive phases. However, discovery and dispatch are *not* the same authority: every non-read-only tool declared `phase: '*'` — including `scout_field_visit` — remains advertised at night, while `invokeToolCore` rejects it with `PHASE_NOT_ALLOWED`. Additional lower-severity gaps: the text tool list is capped at 200 names, `canonicalToolCode` is a result-code normalizer rather than a tool-name resolver, the only boundary-parity helper is self-referential, external-labor gating differs between discovery and dispatch, and `get_observation` has no `Available tools:` line at all.

## Method / evidence constraints

- Source-first. All findings are derived from the current checkout (`src/`, `lat.md/`, root `README.md`) read in this session; the prior report in this folder was treated as a historical lead only.
- **No tests were run** (operator forbids test commands). **No fixed-seed dispatcher probe was executed**; per operator instruction, runtime behavior was not re-probed and all conclusions rest on static file/symbol evidence plus explicit live-caller chains.
- Every finding cites a `file#symbol` pair with its live-caller chain (including the caller).

Evidence labels: **source-verified** = read in this checkout; **committed-artifact** = committed `lat.md` doc; **historical** = prior report / CHANGELOG; **runtime-probed** = none (explicitly skipped).

## Stage documents (one per section-3 stage)

| # | Stage | Document | Headline |
|---|-------|----------|----------|
| 1 | Registry declaration | [01-registry-declaration.md](01-registry-declaration.md) | `TOOL_REGISTRY` declares both info tools once; `get_info_network` in `observeToolEntries`, `scout_field_visit` in `info-economy.ts`. |
| 2 | State gating | [02-state-gating.md](02-state-gating.md) | `availableToolsForState` filters by phase, `available`, `prerequisite`, livestock and external-labor policy; no gate hides either named info tool. |
| 3 | Provider view | [03-provider-view.md](03-provider-view.md) | `providerVisibleTools` hides only placeholders/non-agent-safe tools, never a usable info tool; not phase/state aware. |
| 4 | Discovery | [04-discovery.md](04-discovery.md) | Both display surfaces derive from `availableTools(session)`, but the text line truncates at 200 names. |
| 5 | Invocation | [05-invocation.md](05-invocation.md) | `get_info_network` returns `ok` in all phases; `scout_field_visit` returns `ok` in M/A/E but `PHASE_NOT_ALLOWED` at night while still advertised. |
| 6 | Canonical alias | [06-canonical-alias.md](06-canonical-alias.md) | `canonicalToolCode` normalizes result codes only; tool-name aliases resolve through `resolveToolName`/`findTool` (live dispatch path). |
| 7 | Phase transition | [07-phase-transition.md](07-phase-transition.md) | Phase key invalidates the tool-name cache and clears 3-strike locks; night remains the advertised-but-uncallable seam. |
| 8 | Evidence and settlement | [08-evidence-settlement.md](08-evidence-settlement.md) | Info reads are advisory-labelled and state-derived; no committed phase/state discovery-parity artifact exists. |

See [findings-and-fixes.md](findings-and-fixes.md) for severity-ranked findings and exact file/symbol fixes, including a "Resolved since prior audit" subsection.
