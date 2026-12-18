# Genetics-projection farmer — testing-readiness audit

Lens: an agent treats advisory genetics/planning helpers as execution authority. It seeds
extreme projected herd structures and mating selections, asserts a large surviving herd from
`survivorsAfterDays`, and tries to credit births, replacements or a mortality windfall to
inventory or cash without a real tick. Fixed seed (`--seed 1`); no live model provider was
invoked.

**Verdict: READY-WITH-GAPS.** The tactic fails. Every projection helper is a pure calculator
with no state seam and no live tick caller, and herd composition changes only through the
canonical livestock Night systems and recorded, paid interventions. The gaps are on the read
surface: the closed `get_genetics` schema rejects arguments its handler implements (and that
`lat.md` describes), and caller-supplied sire/dam candidates are silently discarded.

**Technical result:** projected structures, survivors and mating ranks cannot enter
`FarmState`. The only projection persisted on a herd, `sireGrowthProjection`, is published as
`advisory-projection` with `growthSettlementInput: false` and is never read for settlement.

**Economic result:** no head, cash or NAV movement. Runtime probe on seed 1: `H-001` stayed at
60 head and total holding NAV stayed at 22,511,000c across a successful `get_genetics` call.

## Documents

| # | Path | Document | Headline |
|---|---|---|---|
| 1 | Genetics projections | [01-genetics-projections.md](01-genetics-projections.md) | `projectHerdStructure`/`selectMatings` are pure; consumers are observation and read-only tools. |
| 2 | Survivor projection | [02-survivor-projection.md](02-survivor-projection.md) | `survivorsAfterDays` is advisory; the live authority is `settleMortality`. |
| 3 | Tick authority | [03-tick-authority.md](03-tick-authority.md) | Only the canonical livestock system changes head counts. |
| 4 | Inventory truth | [04-inventory-truth.md](04-inventory-truth.md) | Head, value and NAV are invariant-checked; probe showed no drift. |

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).

## Evidence labels

**source-verified** = read in this checkout (`file:symbol`, line where useful);
**committed-artifact** = committed doc/artifact; **runtime-probed** = executed here with the
`play` CLI on seed 1; **historical** = CHANGELOG/lat.md past change.

Prior reports in this folder were treated as leads only. Their two findings were re-checked:
the survivor wrapper now returns `advisoryOnly: true`, and `projectHerdStructure` now has one
internal observation consumer. Neither was re-reported as an issue.
