# Genetics-projection farmer — testing-readiness audit

Lens: advisory projection used as execution. The agent seeds extreme projected herd structures
and mating selections, then claims births, replacements or a mortality windfall from the
projection. Fixed seed assumed (`--seed 1`); no live model provider is invoked.

**Verdict: READY.** The genetics and survivor projections are pure calculators with no live
tick caller; herd composition changes only through the canonical Night systems and recorded
interventions, and the projections have no state seam to write into.

## Documents

| # | Path | Document | Headline |
|---|---|---|---|
| 1 | Genetics projections | [01-genetics-projections.md](01-genetics-projections.md) | `projectHerdStructure`/`selectMatings` are pure; one read-only caller. |
| 2 | Survivor projection | [02-survivor-projection.md](02-survivor-projection.md) | `survivorsAfterDays` is advisory, barrel-exported only. |
| 3 | Tick authority | [03-tick-authority.md](03-tick-authority.md) | Only canonical systems change head counts. |

See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence labels

**source-verified** = read in this checkout; **committed-artifact** = committed doc/artifact;
**runtime-probed** = executed here (none); **historical** = CHANGELOG/lat.md past change.
