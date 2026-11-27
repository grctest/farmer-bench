# Audit — nav-forced-liquidation farmer

**Lens.** book value buckets and bankruptcy haircuts must agree with what sales actually realize

**Verdict.** MOSTLY WORKS — both NAV bases share one bucket fold and haircut table and the seed-1 run is byte-identical to the committed baseline; haircuts remain scoring math rather than realized liquidation quotes, and the counterfactual is a machine-resale proxy.

## Scope

Autonomous single-agent audit of whether this narrow sales/valuation mechanic is exposed, reachable and functionally settled through the public tool surface over a 365-day season. Farming life, succession, and out-of-lens enterprises are excluded. Every documented mechanic was treated as suspect until a live caller and a cash/receivable/NAV/buyer-standing effect were traced.

## Design docs read

`lat.md/scoring.md#NAV and outcomes`, `lat.md/enterprise-economics.md`, `lat.md/marketing-channels.md`.

README.md and the non-test `lat.md/` corpus were read for world/phase-clock/settlement intent; `plans/`, `deferred/`, `lat.md/tests/**` and `lat.md/.cache/**` were excluded.

## Stage index

- [Stage 1 — Orientation — NAV components and rankability](stage-01-orientation.md)
- [Stage 2 — Raw buckets](stage-02-raw-buckets.md)
- [Stage 3 — Growing and perennial value](stage-03-growing-and-perennial.md)
- [Stage 4 — Ecosystem value](stage-04-ecosystem-value.md)
- [Stage 5 — Forced liquidation](stage-05-forced-liquidation.md)
- [Stage 6 — NAV agreement](stage-06-nav-agreement.md)
- [Stage 7 — Outcome](stage-07-outcome.md)
- [Stage 8 — Settlement and evidence](stage-08-settlement-and-evidence.md)

- [Findings and fixes](findings-and-fixes.md)

## Top findings

- **Medium** — Forced-liquidation haircuts are scoring math, not realized sale quotes
- **Medium** — Lens counterfactual is a machine-resale proxy
- **Low** — collectRawSums is module-private

## How results were obtained

- **Source-verified:** exact `file:line` citations and live-caller chains, from current `src/` (not from prior audit folders).
- **Runtime-probed:** the fixed-seed 365-day year was executed and reproduced the committed seed-1 baseline byte-for-byte (NAV, profit, hash, both bases); a pure-helper probe printed the full haircut table.
- **Artifact-backed:** committed `docs/reference/scripted-year-baseline.json` values, replayed by `reference:check` but not re-run by this audit.

## Blockers

No live model was used; runtime evidence came from a byte-identical local source snapshot because the workspace mount throws EIO for direct bun reads. The seed-1 year carries no growing/perennial/ecosystem buckets and no liquidation sale, so those claims are source-verified only; the committed lens delta is seed 3 and machine-resale proxy.
