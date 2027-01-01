# The registry-visibility farmer — audit report

Audit of FarmBench for one narrow systems lens: **phase/state gating must not hide usable information tools while the registry still declares them, and discovery must not advertise tools that cannot be called**. Re-derived from current source and fixed-seed `--seed 1` probes on 2026-12-29.

Prompt: [prompts/extra-prompts/information/13-registry-visibility-farmer.md](../../../../prompts/extra-prompts/information/13-registry-visibility-farmer.md).

## Verdict

**Pass — the registry-visibility loop works for the target information tools, and every audit finding is implemented and verified (2026-12-30).**

- `get_info_network` and `scout_field_visit` are declared once, provider-visible, exported as schemas, listed in the text prompt and native schemas in every interactive phase, and return real `ok` envelopes that change state/decisions.
- Reflection and night gating are correct: `get_info_network` remains listed and callable (read-only), while `scout_field_visit` disappears from discovery and is rejected if guessed.
- Tool-name aliases resolve through `resolveToolName`/`findTool`; `canonicalToolCode` is a result-code normalizer, not a tool-name resolver, and the distinction is now pinned by a regression test.
- The original medium night-phase discovery defect is closed: `availableToolsForState` now applies the same non-interactive night gate as the dispatcher, so night discovery no longer advertises mutation tools.
- The placeholder seam is closed: `isAgentAdmitted` is the single admission authority, dead `nonPlaceholderTools` is removed, and `PLACEHOLDER_TOOL_NAMES` is documented as an introspection set.
- Discovery now derives from `providerVisibleTools`, and the information-domain priority set names only registered canonical tools (`scout_field` added, `request_consultation` removed).

Implementation details and verification are in [findings-and-fixes.md](findings-and-fixes.md#implementation-status-2026-12-30).

The original audit's findings, retained for history:

- **Defect (closed):** `availableToolsForState` did not apply the dispatcher's non-interactive night gate, so a night-state session listed 223 tools including `scout_field_visit`, which then returned `PHASE_NOT_ALLOWED`. No provider round runs at night in the standard loop, so impact was limited to forced/resumed night sessions and host tool views.
- **Dead seam (closed):** `PLACEHOLDER_TOOL_NAMES` had no production caller and `nonPlaceholderTools` had no caller at all; `placeholder: true` entries do not exist, so the placeholder filter was vacuous.
- **Duplication (closed):** `providerVisibleTools` was not the provider discovery authority (discovery re-filtered via `isAgentAdmitted` in `availableToolsForState`); the shared predicate kept them in sync.

Evidence classes: `runtime-probed` (fixed-seed 1), `source-verified`, `unit-test`, and `year-scale-artifact` (committed seed-1 artifacts; no live 365-day run — see [verification.md](verification.md)).

## Stage results

Stage rows below record the original 2026-12-29 audit; the night-gate and discovery seams noted there are closed in the implementation status above.

| Stage | Document | Result |
|---|---|---|
| Registry declaration | [01-registry-declaration.md](01-registry-declaration.md) | **Pass** — both declared once, phase `*`, not placeholders |
| State gating | [02-state-gating.md](02-state-gating.md) | **Pass (qualified)** — live caller matches discovery; night gate gap |
| Provider view | [03-provider-view.md](03-provider-view.md) | **Pass with seam** — filters only `isAgentAdmitted`; not on discovery path |
| Discovery | [04-discovery.md](04-discovery.md) | **Pass** — both tools in text line and native schemas every interactive phase |
| Invocation | [05-invocation.md](05-invocation.md) | **Pass** — real `ok` envelopes, state mutation, decision gate |
| Canonical alias | [06-canonical-alias.md](06-canonical-alias.md) | **Pass** — 7 aliases resolve and dispatch; `canonicalToolCode` is result-code only |
| Phase transition | [07-phase-transition.md](07-phase-transition.md) | **Pass (qualified)** — no stale lock M/A/E; night listing inconsistency |
| Evidence & settlement | [08-evidence-settlement.md](08-evidence-settlement.md) | **Pass** — scouting clears a live spray decision gate |

Findings and exact fixes: [findings-and-fixes.md](findings-and-fixes.md).

## Evidence index

- [verification.md](verification.md) — method, commands, probes, environment, limitations.
- `probes/probe-registry-visibility.seed1.ts` / `.out` — declaration → gating → provider view → discovery → invocation across morning, afternoon, evening and reflection.
- `probes/probe-decision-effect.seed1.ts` / `.out` — `scout_field_visit` clears the live spray `SCOUT_REQUIRED` gate and changes the network snapshot.
- `probes/probe-alias-and-phase.seed1.ts` / `.out` — alias dispatch, phase parity for a phase-gated info tool, result-code canonicalization.
- `probes/probe-night-gating.seed1.ts` / `.out` — night-state discovery vs dispatch inconsistency.

## Method summary

1. Read the design docs first: `lat.md/tool-domains.md#Registry groups`, `lat.md/tools.md#Tool registry`, `lat.md/public-api.md#Tool envelopes`, `lat.md/cli-and-operations.md#Command surface`, and the rest of the non-test `lat.md/` tree plus `README.md`.
2. Traced every symbol named by the prompt to its live caller in `src/farmbench/`, recording source-verified evidence.
3. Adopted the seed-1 farmer persona through the public dispatcher (`createRun` → `createSession` → `invokeTool`), comparing registry, state gating, provider view, prompt line, native schemas and dispatch outcomes phase by phase.
4. Recorded the 365-day limitation: live full-year dispatch is impractical here (~10 s/day); year-scale evidence is the committed seed-1 artifacts `realism/bench/bench.json` (1,460 ticks) and `docs/reference/scripted-year-baseline.json` (365 days), noted in [verification.md](verification.md).

