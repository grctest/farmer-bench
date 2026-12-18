# Zone-strip-geometry farmer — agent-readiness audit

**Lens.** Uneven zone acreage must map to proportional, non-overlapping cell strips with correct
headland exclusion and zero-row neutrality, and that geometry must be observable and settle
honestly through the public tool surface over a fixed-seed 365-day season.

**Persona.** An AI agent at `--seed 1` that defines deliberately uneven zones (e.g. 70/30 acres)
through `define_management_zones`, reads strip coverage through `get_grid_status`, and finishes
each day with `end_phase`. No live model provider was invoked.

**Verdict: READY-WITH-GAPS.** The row-strip builder is acres-proportional with largest-remainder
rounding, tail rows are excluded as headland, a zero-row zone returns `[]` and is neutral in the
means, and `get_grid_status` publishes per-zone strips plus `headlandRows` after the first tick.
But work-order coverage still splits the same zones into **columns**, so zone work and zone
quality are measured over different cells; strip geometry is invisible on the opening phase
before a tick runs; and the documented acres-weighted zone/field rollup helpers are advisory-only
with no live settlement caller.

**Probe status.** Per operator instruction, no tests and no fixed-seed dispatcher probe were run;
all findings are **source-verified** (current file/symbol + live-caller chain). Runtime behaviour
was not re-probed. The two named probe tests (`tests/unit/engine/crop-zones.test.ts`,
`tests/unit/engine/grid-tick-wiring.test.ts`) were read as specifications only, never executed.

## Findings by severity

| Severity | Count |
|---|---|
| High | 1 |
| Medium | 2 |
| Low | 3 |
| **Total** | **6** |

Top findings: (1) row strips vs column coverage use two incompatible zone layouts; (2) strip
geometry is `null` in `get_grid_status` until the first grid tick allocates a field entry;
(3) `fieldRollup`/`cachedFieldRollup` have no live caller and `zoneMean` is advisory-only.

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | Zone acres are authorable; grid dims and strips are readable — but strips are `null` before the first tick. |
| 2 | Proportional mapping | [02-proportional-mapping.md](02-proportional-mapping.md) | Rows follow acreage shares with largest-remainder rounding. |
| 3 | Last-zone remainder | [03-last-zone-remainder.md](03-last-zone-remainder.md) | Remainder goes to largest fractions, not guaranteed the final zone; no cell dropped or duplicated. |
| 4 | Headland exclusion | [04-headland-exclusion.md](04-headland-exclusion.md) | Tail rows are headland in strips, but headland columns in coverage. |
| 5 | Zero-row neutrality | [05-zero-row-neutrality.md](05-zero-row-neutrality.md) | A squeezed zone is `[]` and neutral per zone, but still weights the field mean by its acres. |
| 6 | Cell addressing | [06-cell-addressing.md](06-cell-addressing.md) | `row * cols + col`, hashed by `hashCells` through the live checksum/snapshot path. |
| 7 | Live caller | [07-live-caller.md](07-live-caller.md) | Night close consumes strips; `zoneMean` reaches only the advisory tool, not settlement. |
| 8 | Evidence and settlement | [08-evidence-settlement.md](08-evidence-settlement.md) | Per-zone qDay/strips/checksum are published, but coverage and quality zones disagree. |

See [findings-and-fixes.md](findings-and-fixes.md) for severity-ranked findings, exact file/symbol
fixes, and the **Resolved since prior audit** subsection.

## Evidence labels

- **source-verified** — read in the current checkout; cited with file/symbol and, where relevant, a live-caller chain.
- **committed-artifact** — a doc/spec statement in `lat.md` (design intent, not proof of live behaviour).
- **not re-probed** — runtime/fixed-seed dispatcher behaviour was not executed in this audit.
