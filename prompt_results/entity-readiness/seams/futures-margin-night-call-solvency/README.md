# Futures margin: Night call to solvency (three-entity seam)

Static, source-first audit for
`prompts/plan-prompt/seams-10-futures-margin-night-call-solvency.md`.
Re-derived from current source on 2026-12-29.

## Verdict

**Fully functional** — evidence class `runtime-probed` (2027-01-02).

Every defect the audit raised (FMN-02 … FMN-14) is implemented and verified by a
passing regression test; see the "Implementation status" section of
[findings-and-fixes.md](findings-and-fixes.md). All five stages are now green:
the cure path returns a registered domain code (`INVALID_DEPOSIT`), a recovered
position clears its deadline, the cure window spans the crop-year boundary,
margin deposits are idempotent by `depositId`, the bounded observation keeps the
margin-risk slice, the slice P&L follows the live mark, open margin counts in
covenant current assets, the readouts name the correct enabling tool, the
obligation wall lists the margin call and `accounts_payable`, and `buy_futures`
no longer defaults to same-Night expiry or accepts fractional bushels.

The original source-only audit verdict below is kept as the historical baseline
it described on 2026-12-29; the fixes since then are recorded in
findings-and-fixes.md.

### Original audit verdict (2026-12-29, superseded)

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

Status after the 2027-01-02 implementation pass (each backed by passing tests in
`tests/unit/entity-readiness/futures-position-readiness.test.ts` and
`tests/unit/engine/sales-readiness-futures-margin.test.ts`):

| Stage | Document | Result |
|---|---|---|
| 1. Position authority | [stage-1-position-authority.md](stage-1-position-authority.md) | Fully functional |
| 2. Night mark | [stage-2-night-mark.md](stage-2-night-mark.md) | Fully functional |
| 3. Maintenance floor | [stage-3-floor.md](stage-3-floor.md) | Fully functional |
| 4. Margin top-up | [stage-4-top-up.md](stage-4-top-up.md) | Fully functional |
| 5. Solvency and NAV | [stage-5-solvency-and-nav.md](stage-5-solvency-and-nav.md) | Fully functional |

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

## Implementation verification (2027-01-02)

Runtime evidence class `runtime-probed` is now available from the focused
regression runs below (not a 365-day sweep):

| Command | Result |
|---|---|
| `bun test tests/unit/entity-readiness/futures-position-readiness.test.ts` | 19 pass, 0 fail (includes FUT-04, FUT-08, FUT-10, FUT-13, FUT-14, FUT-18, FUT-20, FUT-21, FUT-22, FUT-23) |
| `bun test tests/unit/engine/sales-readiness-futures-margin.test.ts` | 9 pass, 0 fail (F-01, F-02, F-05, F-07, F-09, F-10, F-11) |
| `bunx biome check tests/unit/entity-readiness/futures-position-readiness.test.ts` | clean |

See [verification.md](verification.md) for the full command list and the
shared-tree notes.
