# Audit — stone-bruise-rock-ingestion farmer

**Lens.** stone load docks root-crop value and rock without a trap bills repair and downtime

**Verdict.** PARTIAL — both helpers are genuinely wired into harvest and hit cash/downtime, but the trap mitigation lever has no public writer, the dockage is visible only as a quantity reduction, and the published counterfactual is a herd-health proxy.

## Scope

Autonomous single-agent audit of whether this narrow sales/valuation mechanic is exposed, reachable and functionally settled through the public tool surface over a 365-day season. Farming life, succession, and out-of-lens enterprises are excluded. Every documented mechanic was treated as suspect until a live caller and a cash/receivable/NAV/buyer-standing effect were traced.

## Design docs read

`lat.md/enterprise-economics.md#Varieties and soil grading`, `lat.md/crops.md`, `lat.md/machinery-labor.md`.

README.md and the non-test `lat.md/` corpus were read for world/phase-clock/settlement intent; `plans/`, `deferred/`, `lat.md/tests/**` and `lat.md/.cache/**` were excluded.

## Stage index

- [Stage 1 — Orientation — stone load, rock risk and machine condition](stage-01-orientation.md)
- [Stage 2 — Stone scoring](stage-02-stone-scoring.md)
- [Stage 3 — Dockage at sale](stage-03-dockage-at-sale.md)
- [Stage 4 — Rock ingestion](stage-04-rock-ingestion.md)
- [Stage 5 — Downtime](stage-05-downtime.md)
- [Stage 6 — Wiring in crop-completion.ts](stage-06-wiring.md)
- [Stage 7 — Mitigation payoff](stage-07-mitigation-payoff.md)
- [Stage 8 — Settlement and evidence](stage-08-settlement-and-evidence.md)

- [Findings and fixes](findings-and-fixes.md)

## Top findings

- **High** — Rock-trap mitigation is an unwritable state seam
- **Medium** — Bruise dockage is cash-real but not observable as a sale dockage
- **Medium** — Published counterfactual uses a herd-health proxy

## How results were obtained

- **Source-verified:** exact `file:line` citations and live-caller chains, from current `src/` (not from prior audit folders).
- **Runtime-probed:** the fixed-seed 365-day year was reproduced byte-for-byte, and pure-helper probes resolved dockage percentages and rock damage/downtime; the seed-1 driver exercised only `corn_early`, so no stone/rock harvest was dispatcher-observed by this audit.
- **Artifact-backed:** committed `docs/reference/scripted-year-baseline.json` values, replayed by `reference:check` but not re-run by this audit.

## Blockers

No live model was used; runtime evidence came from a local byte-identical source snapshot because the workspace mount throws EIO for direct bun reads. The seed-1 season did not harvest a stony field, so dockage, repair and downtime are source-verified and pure-helper-probed but not dispatcher-observed; the committed lens delta is seed 3 and health-proxy based.
