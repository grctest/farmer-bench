# Observability-fidelity farmer — audit index

Re-run of `prompts/extra-prompts/information/10-observability-fidelity-farmer.md` against current `src/` and `lat.md` (no `plans/`, `deferred/`, `lat.md/tests/**` or `lat.md/.cache/**` read). Lens: fidelity levels edit only the prompt view and never canonical state or tool payloads.

**Verdict: PARTIAL — canonical state is frozen, read payloads are not.** `applyObservability` returns projected copies and never accepts `FarmState`; mutation envelopes bypass projection; settled NAV/score come from canonical state. However read-tool payloads are fidelity-projected (including a root `observability` marker), so they are not byte-identical across levels, and `missing` pagination is internally inconsistent. The contract as documented is stronger than what the code delivers.

**Finding count: 3** (2 MEDIUM, 1 LOW). No prior finding is fixed by recent changes.

## Evidence legend

- **[source-verified]** — direct read of the cited file/symbol with its live-caller chain.
- **[committed-artifact]** — a committed file such as `docs/reference/scripted-year-baseline.json`; not regenerated this run.
- **[runtime-probed]** — none. `bun` is unavailable (only `node` is present) and a live model provider is not authorized; no `--seed 1` multi-fidelity probe was executed.

## Stage documents (one per section 3 stage)

1. [01-canonical-baseline.md](01-canonical-baseline.md) — canonical state before fidelity transformation.
2. [02-prompt-view.md](02-prompt-view.md) — `applyObservability` view-only behaviour.
3. [03-observation-build.md](03-observation-build.md) — `buildObservation` and presentation-layer application.
4. [04-tool-payloads.md](04-tool-payloads.md) — tool result equality across levels.
5. [05-alerts.md](05-alerts.md) — fidelity leakage into alerts.
6. [06-round-trip.md](06-round-trip.md) — identical call → identical canonical mutation.
7. [07-settlement.md](07-settlement.md) — cash/NAV/outcome parity across levels.
8. [08-evidence-and-settlement.md](08-evidence-and-settlement.md) — fixed-seed view-only evidence.
9. [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings with exact fixes.

## Design docs consulted

`README.md`; `lat.md/providers.md` (especially `Fidelity and perturbation`); `lat.md/tools.md` (especially `Observations`); `lat.md/architecture.md`; `lat.md/validity.md`; `lat.md/design-decisions.md`; `lat.md/tool-domains.md`; `lat.md/public-api.md`; `lat.md/cli-and-operations.md`; `lat.md/information-programs.md`; `lat.md/weather.md`; `lat.md/marketing-channels.md`; `lat.md/precision-agronomy.md`; `lat.md/community-welfare.md`.
