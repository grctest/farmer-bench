# Futures margin: Night call to solvency (three-entity seam)

Static, source-first audit for
`prompts/plan-prompt/seams-10-futures-margin-night-call-solvency.md`.
Re-derived from current source on 2026-12-29.

## Verdict

**Partially functional** — evidence class `source-verified`.

- **Technical support:** the Night mark, standing-aware maintenance floor,
  margin call, cure tool and balanced settlement exist and are wired through the
  public registry, but the cure path returns an unregistered result code that
  the dispatcher converts to a harness fault, the cure clock survives a market
  recovery, and the cure window truncates across the crop-year boundary.
- **Economic result:** source-derived only. Margin is counted once at par in
  both NAV bases, and an uncovered loss becomes `accounts_payable` without
  minting cash. No fixed-seed dispatcher probe was run, so runtime profitability
  and end-to-end dispatcher success are **not** claimed.

## Probe configuration (recorded, not executed)

| Setting | Value |
|---|---|
| Seed | `1` |
| Ruleset | `realism_v1` |
| Opening scenario | default `buildStartingState(catalog)` opening farm |
| Horizon | 365 days / 4 phases per day (1,460 ticks) |

No runtime probe was performed (no operator authorization in this pass).

## Evidence classes

- `source-verified` — derived from the current `src/` tree.
- `committed-artifact` — a checked-in report/probe, used only as historical
  context, never to establish current status.
- `runtime-probed` — none in this pass.

## Stage results

| Stage | Document | Result |
|---|---|---|
| 1. Position authority | [stage-1-position-authority.md](stage-1-position-authority.md) | Partially functional |
| 2. Night mark | [stage-2-night-mark.md](stage-2-night-mark.md) | Fully functional (source-verified) |
| 3. Maintenance floor | [stage-3-floor.md](stage-3-floor.md) | Partially functional |
| 4. Margin top-up | [stage-4-top-up.md](stage-4-top-up.md) | Partially functional |
| 5. Solvency and NAV | [stage-5-solvency-and-nav.md](stage-5-solvency-and-nav.md) | Partially functional |

## Findings

See [findings-and-fixes.md](findings-and-fixes.md). Ranked:
FMN-02 (High), FMN-03/04/05/06/08/09 (Medium), FMN-07/10/11/12/13 (Low).

## Verification

See [verification.md](verification.md) for the anchor table, commands and
evidence classes.

## Scope

Only the futures margin call → cure → liquidation → NAV/payable seam and the
futures instruments it serves. No source, test, catalog, config or `lat.md/`
file was modified.
