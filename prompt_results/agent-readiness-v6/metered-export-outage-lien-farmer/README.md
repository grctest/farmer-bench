# Prompt: The metered-export-outage-lien farmer

Static agent-readiness audit for `prompts/scenario-prompts/104-metered-export-outage-lien-farmer.md`, re-derived from current `src/` and `lat.md/` on 2026-12-28.

## Persona run parameters

| Parameter | Value |
|---|---|
| Seed | `mex104-lien-2026` (fixed for this audit) |
| Ruleset | `realism_v1` (the only ruleset; `resolveRunConfig`) |
| Opening scenario | `buildStartingState` default opening, no energy site, no power seam |
| Horizon | 365 days / 1,460 ticks |
| Runtime probe | **Not run** — no fixed-seed dispatcher probe was authorised; every claim is `source-verified` unless labelled otherwise |

## Overall verdict

**Partially functional — source-verified, not runtime-probed.**

The narrow strategy's core loop exists and is mostly implemented:

- **Stage 1 (Meter truth)** — fully functional on the gates checked: state-derived meter only, caller price/quantity ignored, one settlement, once-keyed.
- **Stage 5 (Release and basis)** — fully functional on source: payoff → release → one cash posting, energy site valued once in `structures`, decommission liability once in `obligations`, export receivable in `receivables`.
- **Stages 2, 3 and 4** — pass the main path but fail closed-gate coverage on specific paths recorded below (three Medium findings, three Low findings).

Technical support and economic viability are reported separately: the mechanism is technically reachable, but a single 365-day season cannot profit from a field-to-energy conversion — `capital = 900,000c/ac`, `annual = 120,000c/ac`, `paybackYears = 7.5`, and annual settlement is only due on day 365 (`ENERGY_SETTLEMENT_DAYS = 365`). The conversion tool honestly publishes `navDeltaCents = -330,000c/ac` on the holding basis.

## Findings at a glance

| ID | Severity | Title |
|---|---|---|
| MEX-03 | Medium | `powerExportLienBlock` drops the documented `power_export` lien branch (doc + committed regression test still expect it) |
| MEX-05 | Medium | An outage covering the day-365 settlement silently discards the year's export share; a mid-year outage has no effect on export revenue at all |
| MEX-07 | Medium | `respond_to_incident(action: start_generator)` is cost-only and does not restore backup power |
| MEX-06 | Low | `sellAutomationAsset` can leave `autoTransfer: true` with no `generator_auto_transfer` asset (infrastructure generator path) |
| MEX-10 | Low | `sell_power_export` / `settle_power_export` / `settle_energy_contracts` carry no `inputSchema` (permissive; rejected under `FARMBENCH_STRICT_SCHEMAS=1`) |
| MEX-11 | Low | `sell_power_export` profit lever advertises `tool: settle_energy_contracts` and does not require metered kWh / live grid |

Resolved items from the prompt notes were re-checked and are **not** re-reported: MEX-01 (populated-seam transfer switch), MEX-02 (meter accrual while the grid is down), M104-01 (`reportGridOutage` cause normalisation), M104-03 (`nextCreditSequence` notices).

## Report contents

- [verification.md](verification.md) — anchors, symbols, evidence classes, provenance
- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings with fixes and regression scenarios
- [stage-1-meter-truth.md](stage-1-meter-truth.md)
- [stage-2-outage.md](stage-2-outage.md)
- [stage-3-critical-load.md](stage-3-critical-load.md)
- [stage-4-lien-gate.md](stage-4-lien-gate.md)
- [stage-5-release-and-basis.md](stage-5-release-and-basis.md)

## Method

- Source-first: `TOOL_REGISTRY` → `providerVisibleTools`/`exportToolSchemas` → `availableToolsForState` → `validateToolArgs`/`normalizeToolArgKeys` → `invokeTool` → handler → engine → scheduler/Night → observation → ledger/scoring → invariants.
- Evidence classes: `source-verified` for every claim in this pass; no `runtime-probed` claims were made; committed tests are cited as `committed-artifact` leads only.
- Scope: agentic farming operations and system functionality; home life and succession planning were not considered.

