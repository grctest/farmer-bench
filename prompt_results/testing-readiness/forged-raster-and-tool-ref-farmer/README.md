# Forged-raster and tool-ref farmer - testing-readiness audit

Lens: advisory view treated as authority. The agent alters a `get_grid_status`
summary and feeds it back into settlement, and builds state with a tool
reference before the registry names are installed. Expected outcomes:
settlement from engine truth and a caught unknown reference; a forged summary
that changes price or a silently accepted reference would be a finding.

Persona: an AI agent on one fixed-seed 365-day season through the public tool
surface (no live model provider).

**Verdict: READY-WITH-GAPS.** The grid summary cannot reach settlement by
construction and registry references are validated once names are installed.
One lat.md claim about the spray kernel being advisory is contradicted by the
live grid tick.

## Authority-path documents

| # | Path | Document | Headline |
|---|---|---|---|
| 1 | Summary advisory | [01-summary-advisory.md](01-summary-advisory.md) | `get_grid_status` is a read-only projection with no settlement input. |
| 2 | Engine truth wins | [02-engine-truth-wins.md](02-engine-truth-wins.md) | Zone commits and prices read persisted state, not tool views. |
| 3 | Advisory kernel | [03-advisory-kernel.md](03-advisory-kernel.md) | `sprayDepositCell` has a live default-path caller (doc says otherwise). |
| 4 | Unknown reference | [04-unknown-reference.md](04-unknown-reference.md) | `UNKNOWN_TOOL` is returned once registry names are installed. |
| 5 | No duplicate validation | [05-no-duplicate-validation.md](05-no-duplicate-validation.md) | Validation is pure; the installed set is a single module-level authority. |

See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence labels

**source-verified** = read in this checkout; **committed-artifact** = committed
doc/artifact; **runtime-probed** = executed here (none - Bun is not installed in
this environment); **historical** = CHANGELOG or lat.md past change.
