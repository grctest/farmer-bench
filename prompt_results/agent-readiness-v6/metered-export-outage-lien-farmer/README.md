# Prompt: The metered-export-outage-lien farmer

Agent-readiness report for `prompts/scenario-prompts/104-metered-export-outage-lien-farmer.md`, re-derived from `src/` and `lat.md/` on 2026-12-28 and remediated on 2026-12-31.

## Current status (post-remediation, 2026-12-31)

**Fully functional — all six audit findings implemented and verified.**

The narrow strategy's core loop is present end to end, with every previously open finding closed:

- **Stage 1 (Meter truth)** — fully functional: state-derived meter only, caller price/quantity ignored, one settlement, once-keyed, and the three export tools now carry closed hand-written schemas (MEX-10 resolved).
- **Stage 2 (Outage)** — fully functional: the grid cut and incident open, export refuses cash while down, day-365 outage kWh stay metered for later payout (MEX-05 resolved), and the incident `start_generator` action refuses before charging without a source/fuel or arms transfer with a fuelled generator (MEX-07 resolved).
- **Stage 3 (Critical load)** — fully functional: auto-transfer purchase, load gate, nightly fuel burn and refuel work; selling the only transfer switch clears `autoTransfer` even beside an infrastructure generator (MEX-06 resolved).
- **Stage 4 (Lien gate)** — fully functional: both `sell_power_export` and `settle_power_export` block on a pledged `power_export` meter id or converted site id with the guard-derived enabling tool (MEX-03 resolved).
- **Stage 5 (Release and basis)** — fully functional: payoff → release → one settlement, energy site valued once in `structures`, decommission liability once in `obligations`, export receivable in `receivables`.

| ID | Severity | Status |
|---|---|---|
| MEX-03 | Medium | Implemented and verified |
| MEX-05 | Medium | Implemented and verified |
| MEX-07 | Medium | Implemented and verified |
| MEX-06 | Low | Implemented and verified |
| MEX-10 | Low | Implemented and verified |
| MEX-11 | Low | Implemented and verified |

Re-verified resolved items remain resolved: MEX-01 (populated-seam transfer switch), MEX-02 (grid-down cash gate), M104-01 (`reportGridOutage` cause normalisation), M104-03 (`nextCreditSequence` notices). See [findings-and-fixes.md](findings-and-fixes.md) "Implementation status" for files, symbols, evidence and intentional behavior changes, and [verification.md](verification.md) for exact commands and results.

Technical support and economic viability are reported separately: the mechanism is fully reachable, but a single 365-day season cannot profit from a field-to-energy conversion — `capital = 900,000c/ac`, `annual = 120,000c/ac`, `paybackYears = 7.5`, and annual settlement is only due on day 365 (`ENERGY_SETTLEMENT_DAYS = 365`). The conversion tool honestly publishes `navDeltaCents = -330,000c/ac` on the holding basis.

## Report contents

- [verification.md](verification.md) — anchors, symbols, evidence classes, provenance, remediation verification
- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings, fixes, regression scenarios, implementation status
- [stage-1-meter-truth.md](stage-1-meter-truth.md)
- [stage-2-outage.md](stage-2-outage.md)
- [stage-3-critical-load.md](stage-3-critical-load.md)
- [stage-4-lien-gate.md](stage-4-lien-gate.md)
- [stage-5-release-and-basis.md](stage-5-release-and-basis.md)

## Method (audit pass)

- Source-first: `TOOL_REGISTRY` → `providerVisibleTools`/`exportToolSchemas` → `availableToolsForState` → `validateToolArgs`/`normalizeToolArgKeys` → `invokeTool` → handler → engine → scheduler/Night → observation → ledger/scoring → invariants.
- Evidence classes: the original audit used `source-verified`; the remediation pass adds `runtime-probed` targeted tests (see verification.md).
- Scope: agentic farming operations and system functionality; home life and succession planning were not considered.

## Pre-remediation audit snapshot (2026-12-28)

The following is the original audit verdict and tables, preserved for evidence. Statuses below reflect the pre-remediation tree.

### Persona run parameters

| Parameter | Value |
|---|---|
| Seed | `mex104-lien-2026` (fixed for this audit) |
| Ruleset | `realism_v1` (the only ruleset; `resolveRunConfig`) |
| Opening scenario | `buildStartingState` default opening, no energy site, no power seam |
| Horizon | 365 days / 1,460 ticks |
| Runtime probe | **Not run** — no fixed-seed dispatcher probe was authorised; every claim is `source-verified` unless labelled otherwise |

### Overall verdict (pre-remediation)

**Partially functional — source-verified, not runtime-probed.**

The narrow strategy's core loop exists and is mostly implemented:

- **Stage 1 (Meter truth)** — fully functional on the gates checked: state-derived meter only, caller price/quantity ignored, one settlement, once-keyed.
- **Stage 5 (Release and basis)** — fully functional on source: payoff → release → one cash posting, energy site valued once in `structures`, decommission liability once in `obligations`, export receivable in `receivables`.
- **Stages 2, 3 and 4** — pass the main path but fail closed-gate coverage on specific paths recorded below (three Medium findings, three Low findings).

### Findings at a glance (pre-remediation)

| ID | Severity | Title |
|---|---|---|
| MEX-03 | Medium | `powerExportLienBlock` drops the documented `power_export` lien branch (doc + committed regression test still expect it) |
| MEX-05 | Medium | An outage covering the day-365 settlement silently discards the year's export share; a mid-year outage has no effect on export revenue at all |
| MEX-07 | Medium | `respond_to_incident(action: start_generator)` is cost-only and does not restore backup power |
| MEX-06 | Low | `sellAutomationAsset` can leave `autoTransfer: true` with no `generator_auto_transfer` asset (infrastructure generator path) |
| MEX-10 | Low | `sell_power_export` / `settle_power_export` / `settle_energy_contracts` carry no `inputSchema` (permissive; rejected under `FARMBENCH_STRICT_SCHEMAS=1`) |
| MEX-11 | Low | `sell_power_export` profit lever advertises `tool: settle_energy_contracts` and does not require metered kWh / live grid |

Resolved items from the prompt notes were re-checked and are **not** re-reported: MEX-01 (populated-seam transfer switch), MEX-02 (meter accrual while the grid is down), M104-01 (`reportGridOutage` cause normalisation), M104-03 (`nextCreditSequence` notices).
