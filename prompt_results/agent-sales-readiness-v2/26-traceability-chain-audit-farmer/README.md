# Audit — traceability-chain-audit farmer

**Lens.** lot lineage and custody records should reduce sale risk and rejection

**Verdict.** MOSTLY WORKS — lineage is a real sale gate and residue coupling is live; the persona's published counterfactual injects a synthetic NAV credit, and the prompt's cited symbol path is stale.

## Scope

Autonomous single-agent audit of whether this narrow sales/valuation mechanic is exposed, reachable and functionally settled through the public tool surface over a 365-day season. Farming life, succession, and out-of-lens enterprises are excluded. Every documented mechanic was treated as suspect until a live caller and a cash/receivable/NAV/buyer-standing effect were traced.

## Design docs read

`lat.md/compliance-trade.md#Chain audit and verification`, `lat.md/compliance-trade.md#Food safety`, `lat.md/crops.md`, `lat.md/enterprise-economics.md`.

README.md and the non-test `lat.md/` corpus were read for world/phase-clock/settlement intent; `plans/`, `deferred/`, `lat.md/tests/**` and `lat.md/.cache/**` were excluded.

## Stage index

- [Stage 1 — Orientation — lineage, custody gaps and audit status](stage-01-orientation.md)
- [Stage 2 — Record creation](stage-02-record-creation.md)
- [Stage 3 — Completeness](stage-03-completeness.md)
- [Stage 4 — Audit report](stage-04-audit-report.md)
- [Stage 5 — Residue coupling](stage-05-residue-coupling.md)
- [Stage 6 — Rejection and risk](stage-06-rejection-and-risk.md)
- [Stage 7 — Remediation](stage-07-remediation.md)
- [Stage 8 — Settlement and evidence](stage-08-settlement-and-evidence.md)

- [Findings and fixes](findings-and-fixes.md)

## Top findings

- **Medium** — Published counterfactual injects a synthetic traceability credit
- **Medium** — Prompt cites a stale path for residueTestOutcome
- **Low** — Per-lot traceability not surfaced in sales observation

## How results were obtained

- **Source-verified:** exact `file:line` citations and live-caller chains, from current `src/` (not from prior audit folders).
- **Runtime-probed:** the fixed-seed 365-day year was reproduced byte-for-byte; no trace-gated sale was dispatcher-observed in the seed-1 crop-only year.
- **Artifact-backed:** committed `docs/reference/scripted-year-baseline.json` values, replayed by `reference:check` but not re-run by this audit.

## Blockers

No live model was used; runtime evidence came from a byte-identical local snapshot due to mount EIO. The seed-1 year is crop-only, so no traced/untraced cash comparison was observed; the committed lens delta is seed 3 and seam-injected.
