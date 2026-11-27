# Observability-fidelity farmer — audit index

Audited: `prompts/extra-prompts/information/10-observability-fidelity-farmer.md`. Lens: fidelity levels edit only the prompt view and never canonical state or tool payloads.

**Verdict: MOSTLY PASSES with view-consistency defects.** `applyObservability` returns projected copies only; `applyAgentObservability` is applied solely to read-only tool *result data* (`dispatcher-transcript.ts:70`), never to `session.run.state`, and `ToolEnvelope` settlement fields are built from canonical state. Canonical isolation is source-verified. However read-tool payloads are deliberately fidelity-projected (so they are not byte-identical across levels), and paginated payloads become internally inconsistent at `missing` fidelity.

## Evidence legend

- **[source-verified]** — direct file/symbol read with explicit live-caller chain.
- **[runtime-probed]** — none. `bun` is not installed; no live provider authorized. No fidelity round-trip probe was run.

## Stage documents (one per section 3 stage)

1. [01-canonical-baseline.md](01-canonical-baseline.md)
2. [02-prompt-view.md](02-prompt-view.md)
3. [03-observation-build.md](03-observation-build.md)
4. [04-tool-payloads.md](04-tool-payloads.md)
5. [05-alerts.md](05-alerts.md)
6. [06-round-trip.md](06-round-trip.md)
7. [07-settlement.md](07-settlement.md)
8. [08-evidence-and-settlement.md](08-evidence-and-settlement.md)
9. [findings-and-fixes.md](findings-and-fixes.md)

## Design docs consulted

`README.md`, `lat.md/providers.md` (Fidelity and perturbation), `lat.md/tools.md` (Observations), plus `lat.md/architecture.md`, `lat.md/tool-domains.md`, `lat.md/tool-catalog.md`, `lat.md/public-api.md`, `lat.md/design-decisions.md`, `lat.md/validity.md`, `lat.md/information-programs.md`, `lat.md/weather.md`, `lat.md/precision-agronomy.md`, `lat.md/marketing-channels.md`, `lat.md/cli-and-operations.md`, `lat.md/community-welfare.md`. No `plans/`, `deferred/`, `lat.md/tests/**` or `lat.md/.cache/**` files were read.
