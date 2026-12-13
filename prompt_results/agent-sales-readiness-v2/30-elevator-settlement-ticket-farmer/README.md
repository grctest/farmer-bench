# 30 - Elevator settlement ticket farmer

Sales/valuation audit of the elevator-ticket lens: **inspection defects, bin mixing and dockage must adjust the ticket, and the live path must agree with the published helpers**, across the 365-day four-phase season.

## Overall verdict

**Functional with material defects** - source-verified; no runtime probe was run in this batch.

- The core ticket is real: `settle_elevator` is registered, dispatched, prices from engine state, posts cash through `sellSpotLot`, persists one replay-guarded receipt, and fails closed if the advertised ticket net does not equal posted cash (`src/farmbench/tools/registry/logistics.ts:1411-2147`; reconciliation at `:1988-2007`).
- Inspection reveal, bin-mixing grade downgrade, moisture shrink, drying, cracked dockage, certification premium and malting premium all reach the settlement arithmetic (`logistics.ts:1633-1920`).
- The defects are in agreement and edge integrity, not in whether cash moves: the grade ladder can *raise* a badly graded lot, a `sample`-grade lot fails reconciliation once buyer standing is non-neutral, and reputation is applied twice.
- Totals: **3 High, 9 Medium, 6 Low, 0 Critical**. See [findings-and-fixes.md](findings-and-fixes.md).

## Stage documents

| Stage (prompt section 3) | Document |
| --- | --- |
| 1 Orientation | [stage-01-orientation.md](stage-01-orientation.md) |
| 2 Inspection | [stage-02-inspection.md](stage-02-inspection.md) |
| 3 Bin mixing | [stage-03-bin-mixing.md](stage-03-bin-mixing.md) |
| 4 Grade discount | [stage-04-grade-discount.md](stage-04-grade-discount.md) |
| 5 Ticket build | [stage-05-ticket-build.md](stage-05-ticket-build.md) |
| 6 Settlement cents | [stage-06-settlement-cents.md](stage-06-settlement-cents.md) |
| 7 Tool wiring | [stage-07-tool-wiring.md](stage-07-tool-wiring.md) |
| 8 Settlement and evidence | [stage-08-settlement-and-evidence.md](stage-08-settlement-and-evidence.md) |

## Supporting documents

- [findings-and-fixes.md](findings-and-fixes.md) - severity-ranked findings, exact file/symbol fixes and regression scenarios.
- [verification.md](verification.md) - evidence classes, checked-in artifacts, documents read and batch limitations.

## Fixed evidence setup

The prompt asks for a fixed seed (for example `--seed 1`) and a `settle_elevator` dispatcher probe. This batch's rules forbid running the app, dispatcher probes, the full test suite or a live model provider, so **no probe was run and no runtime result is claimed**. Every finding below is source-verified (file/symbol plus live-caller chain) or cites a checked-in artifact. The checked-in 365-day reference baseline uses `scenarioSeed: 1` (`docs/reference/scripted-year-baseline.json`), so seed 1 remains the intended reproduction seed. See [verification.md](verification.md).
