# 63 - The flower-grade-premium farmer

Audit of the florist_a / florist_b / florist_c / cull lens: grades come from the lot, interact with standing, and cannot be regraded by a caller at sale time. Scope is the sales tech tree over a 365-day season, not the whole farming life.

Evidence labels: **source-verified** (file/symbol with live-caller chain), **runtime-probed** (fixed-seed `bun -e` dispatcher/engine probe), **committed-artifact** (checked-in JSON/register), **historical** (prior run output). Every finding in [findings-and-fixes.md](findings-and-fixes.md) carries one of the first two. Probes were run on the opening state with the in-repo engine and dispatcher; no test suite and no full 365-day run were executed (operator compute constraint - and the first whole-field flower harvest makes a full year impossible, see F63-01).

## Verdict

**NOT READY - the loop does not work end-to-end.** The florist ladder is real and single-sourced (`grade-discounts.ts#GRADE_DISCOUNTS` = 0 / 0.08 / 0.22 / 0.65), grades are stamped from harvest quality and read back from the lot, and a caller cannot regrade a lot. But:

1. **The observation crashes on every whole-field flower lot** (`FL-` lots sort ahead of opening inventory; `spotQuoteForLot` throws `NON_BUSHEL_LOT`), so the first cut ends the attempt as a non-rankable harness error.
2. **The standing premium never reaches cash**: the booked bunch value caps the standing-scaled florist quote, and `settle_florist_demand` ignores standing entirely.
3. **The dedicated cull buyer cannot buy culls**: `'cull'` is in `UNSOUND_LOT_GRADES`, so `flower_cull` returns `UNSOUND_LOT`; paid disposal is the only exit.

## Stage documents

| Stage | Document | Status |
|---|---|---|
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | **dead/missing** - observation throws on whole-field flower lots |
| 2 Grade truth from lot | [stage-2-grade-truth-from-lot.md](stage-2-grade-truth-from-lot.md) | **works** (route-dependent book value, F63-05) |
| 3 Published haircut table | [stage-3-published-haircut-table.md](stage-3-published-haircut-table.md) | **works** (provenance gap, F63-12) |
| 4 Standing interaction | [stage-4-standing-interaction.md](stage-4-standing-interaction.md) | **advisory-only** - computed/persisted, not payable |
| 5 No regrading by caller | [stage-5-no-regrading-by-caller.md](stage-5-no-regrading-by-caller.md) | **works** on `sell_direct`; silent ignore on `settle_florist_demand` |
| 6 Lot value cap | [stage-6-lot-value-cap.md](stage-6-lot-value-cap.md) | **works as specified** - and is what kills standing |
| 7 Tool and catalog wiring | [stage-7-tool-and-catalog-wiring.md](stage-7-tool-and-catalog-wiring.md) | **dead/missing** cull outlet; partial schemas |
| 8 Settlement and evidence | [stage-8-settlement-evidence.md](stage-8-settlement-evidence.md) | **dead/missing** end-to-end; settlement itself posts correctly |

Findings: [findings-and-fixes.md](findings-and-fixes.md) - 15 findings: 1 critical, 3 high, 5 medium, 6 low.

## Probe conventions

- Sale-path probes draw no RNG, so `--seed 1` is the run convention; the seed-dependent demand cap was repeated at published `weatherSeed` `'1'` (249 bunches) and `'2'` (211 bunches) and the standing result did not change.
- Probes invoke the real handlers through `createSession`/`invokeTool` (dispatcher) or the registered tool entry, never the test suite.
- Exact commands, observed ledger deltas and inspected symbols are in each stage document.
