# The grain dry-down and moisture farmer — agentic readiness audit (v4)

## Scope

Fresh re-analysis of one narrow strategy: a moisture manager whose edge is dry-down — cutting at the right field moisture, drying to safe storage, humidity-driven equilibrium, and avoiding shatter, dockage and mycotoxin. Contracts, hedging, processing, bin capital, elevator choice, home life and succession are out of scope except where a moisture decision touches them. In scope: all seven stages in prompt §3 and the four-phase/365-day tool surface.

## Method

- Read every non-test `lat.md/*.md` doc plus root `README.md` (excluding `lat.md/tests/**`, `lat.md/.cache/**`, `plans/`, `deferred/`), focusing on `lat.md/crop-operations`, `lat.md/crops`, `lat.md/weather`, `lat.md/marketing-channels`, `lat.md/tool-domains`, `lat.md/tool-catalog`, `lat.md/agent-readiness`.
- Consulted v1/v2 (none for this scenario), the v3 folder (`agent-readiness-v3/drydown-moisture-farmer/README.md`, `findings-and-fixes.md` + stage docs), `CHANGELOG.md`, and `lat.md/agent-readiness.md` (V2, Post-v2/Final, V3 sweep, V3 findings remediation).
- Re-derived every v3 finding (D-01…D-11, F-01…F-03) against current source by opening cited `src/...` files. Baseline read directly. **v3 fixed-seed probes were NOT re-run in v4 (source-verified, runtime not re-probed)**; v3 probe numbers are historical.

## Fresh bottom line

Moisture remains **decisive but only half-live**. Drying/lots/wet-holding/rejection still mutate real state (F-01/02/03 working). Two post-v3 fixes landed: an **`aerate` action now exists** on `manage_storage` and uses humidity-driven EMC (`storage.ts:628,814`; `drying.ts:658`) — partial D-03; and **`soybeanShatterBushelsPerAcre` now has a live caller** (`crop-completion.ts:865`) — partial D-02; plus the **elevator haul-lot invariant exemption** closes D-11's run crash. Published profitability flags are verified bidirectionally but seed 1 is unprofitable, so D-05 remains partial. Still open: no predicted field moisture before cutting (D-01), cosmetic dryer fuel (D-04), no storage-status tool (D-03 residual), dead calibrated drydown/EMC helpers (D-02 residual), proposed harvest orders (D-06), yard lots with no wet-holding clock (D-07), fixed-temperature mycotoxin (D-08), crop-blind 15% dry target (D-09), undersized starter bin (D-10).

## Findings at a glance

| ID | Severity | Status | Summary |
|---|---|---|---|
| D-01 | Critical | still-open | No predicted field-harvest moisture/drydown exposed before cutting. |
| D-02 | High | still-open (partial) | Shatter helper now wired; calibrated drydown and soybean EMC still dead. |
| D-03 | High | still-open (partial) | `aerate` action + EMC now live; no storage-status tool; bin prep still standard-inert. |
| D-04 | High | still-open | Dryer fuel still advisory; no ledger debit or budget gate. |
| D-05 | High | still-open (partial) | Published flags verified bidirectionally; seed 1 unprofitable, no moisture driver/band. |
| D-06 | Medium | still-open | Harvest work order still `proposed`; no auto-bind in `field-work.ts`. |
| D-07 | Medium | still-open | Wet-holding clocks still start only in `store_grain`. |
| D-08 | Medium | still-open | Mycotoxin still fixed-temperature/slow with no pre-sale alert. |
| D-09 | Medium | still-open | `dry_batch` still defaults to 15%, ignoring crop-specific safe storage. |
| D-10 | Medium | still-open | Starter bin still cannot hold a 40-acre harvest. |
| D-11 | High | FIXED | Elevator lot no longer crashes the next tick (shared invariant exemption). |
| F-01/02/03 | — | FIXED | Drying regrade/cost, wet-grain rejection/dockage, humidity drydown/wet holding verified working. |

## Document map

| Document | Stage |
|---|---|
| [stage-1-orientation.md](stage-1-orientation.md) | Field/humidity/wet-holding observability |
| [stage-2-cut-timing.md](stage-2-cut-timing.md) | Field harvest moisture, moisture loss, shatter |
| [stage-3-drying.md](stage-3-drying.md) | Throughput, batch sizing, fuel, discounts |
| [stage-4-aeration-equilibrium.md](stage-4-aeration-equilibrium.md) | EMC, humidity aeration, safe storage |
| [stage-5-wet-grain-risk.md](stage-5-wet-grain-risk.md) | Mycotoxin, silo heating, wet-holding clocks |
| [stage-6-sale.md](stage-6-sale.md) | Elevator moisture disposition and settled value |
| [stage-7-profit.md](stage-7-profit.md) | Fixed-seed 365-day economics |
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked findings, exact fixes, closed v3 items |

## Severity legend

- **Critical** — removes the persona's core decision (cut timing) or crashes a run.
- **High** — blocks or badly misleads a competent moisture manager.
- **Medium** — degraded information, dead code or workaround-heavy mechanic.
- **FIXED / still-open** — v3 status re-derived against current source; "partial" noted where wiring landed.
