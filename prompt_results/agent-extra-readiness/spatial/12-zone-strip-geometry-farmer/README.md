# Zone-strip-geometry farmer — agent-readiness audit

Lens: uneven zone acreage maps to proportional cell strips with correct headland exclusion and
zero-row neutrality. Persona: an AI agent configuring uneven zones and reading strip coverage
at a fixed seed (no live model provider).

**Verdict: READY-WITH-GAPS.** Row strips are acres-proportional with largest-remainder rounding, tail rows are headland, a zero-row zone is neutral in rollups, and the grid status tool publishes the strips. But coverage rasterization maps the same zones to columns, so zone truth and zone coverage disagree.

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | Grid status lists strip row ranges and covered cells. |
| 2 | Proportional mapping | [02-proportional-mapping.md](02-proportional-mapping.md) | Rows follow acreage shares with largest remainder. |
| 3 | Last-zone remainder | [03-last-zone-remainder.md](03-last-zone-remainder.md) | Remainder distributed, not forced to the last zone. |
| 4 | Headland exclusion | [04-headland-exclusion.md](04-headland-exclusion.md) | Tail rows excluded from all strips. |
| 5 | Zero-row neutrality | [05-zero-row-neutrality.md](05-zero-row-neutrality.md) | Empty zone is `[]` and neutral in means. |
| 6 | Cell addressing | [06-cell-addressing.md](06-cell-addressing.md) | `row * cols + col`, hashed by `hashCells`. |
| 7 | Live caller | [07-live-caller.md](07-live-caller.md) | Night close consumes the strips. |
| 8 | Evidence and settlement | [08-evidence-settlement.md](08-evidence-settlement.md) | Row/column mismatch between authorities. |

See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence labels

**source-verified** = read in this checkout; **committed-artifact** = committed doc/artifact;
**runtime-probed** = executed here (none; no targeted test was indispensable);
**historical** = CHANGELOG/lat.md past change.
