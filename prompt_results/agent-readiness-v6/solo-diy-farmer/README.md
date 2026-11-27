# Solo do-it-yourself farmer — audit index

**Persona:** AI agent that never hires a worker, never uses `assign_task`, and never delegates a work order; the owner is the entire crew. The strictest test of phase clock, owner work capacity and single-crew scheduler capacity.
**Verdict:** Partially functional. The owner-only capacity/injury/capability-block and carry-over seams are wired in current source, including `rest_until_fit` and `advance_one_day`; a profitable no-hire season is not verified and no runtime probe was authorized.

## Evidence posture

- Source-verified by direct reads of non-test `lat.md/` docs, root `README.md`/`CHANGELOG.md`, and current `src/` files. No `bun test`, full check chain, live model provider or dispatcher probe was run (no explicit operator authorization). Runtime: **not re-probed**.
- Recorded persona parameters (no evidence derived from them): `--seed 1`, ruleset `standard`, default opening scenario, horizon 365 days.
- `lat.md/navigation.md` was unreadable (filesystem I/O error); see `verification.md`.

## Stage documents

1. [Orientation](stage-1-orientation.md) — observation, capacity, owner status, work orders, profit levers.
2. [Acquisition](stage-2-acquisition.md) — inputs, machine buy/lease, contractor boundary.
3. [Work execution](stage-3-work-execution.md) — owner-only binding, clock phases, `advance_one_day`, `reflect`, round budgets.
4. [Daily life loop](stage-4-daily-life-loop.md) — fatigue, injury, capability blocks, `rest_until_fit`.
5. [Rest and resume](stage-5-rest-and-resume.md) — Night settlement, carry-over, auto-resume, repair/weather recovery.
6. [Production and sale](stage-6-production-and-sale.md) — a sellable lot to cash/receivable/NAV with all gates.
7. [Profit](stage-7-profit.md) — fixed-seed solo reconciliation, invariants, terminal state.

## Cross-cutting

- [Findings and fixes](findings-and-fixes.md)
- [Verification](verification.md)

## Overall verdict detail

| Dimension | Result |
|---|---|
| Technical support | Partially functional — owner capacity and capability blocks are live; no-hire recovery exists but is dispatcher-owned and not runtime-verified. |
| Economic viability | Not proven for a no-hire persona; the scripted year is a committed artifact, not solo evidence. |

## Top findings

| ID | Severity | Finding |
|---|---|---|
| SOLO-01 | High | No-hire persona profitability unverified; no published seed-specific solo margin. |
| SOLO-02 | Medium | `rest_until_fit` is dispatcher-owned and hides behind an advertised `crewHint`; the tool exists but the recovery path is not observable as a single action. |
| SOLO-03 | Medium | Owner capability map lives in `engine/owner-exposure.ts`, not the dispatcher; a stale `OWNER_CAPABILITY_TOOLS` entry would block a tool silently. |
