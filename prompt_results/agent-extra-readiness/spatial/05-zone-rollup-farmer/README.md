# Zone-rollup farmer — agent-readiness audit

**Lens:** cell quality rolls into zone means, field quality and NAV. **Persona:** an AI agent
managing uneven zones through a 365-day season on a fixed seed (`--seed 1` reference framing,
no live model provider, no test execution).

**Verdict: READY-WITH-GAPS.** The core engine chain is live and acreage-weighted at the
field level: `qDayRollup` is called at the Night close, `state.gridQuality.qDayByZone` is
written to canonical state, and `zoneCropValues` scales each valued zone stand's growing
mark by that zone's closed quality through `scoreFarmRun`. But the narrower operational
guarantee the lens tests is only partly delivered to an agent: the named acreage-weighted
zone-scalar rollup is computed and discarded, zoned harvest settlement never reads the
rollup, zone means average the whole footprint (neutral untouched cells included) rather
than worked area, and the NAV zone lines the agent can read omit the quality factor that
actually moves NAV.

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | Zones/acres/NAV tools exist; quality is only in `get_grid_status`, undescribed. |
| 2 | Cell quality | [02-cell-quality.md](02-cell-quality.md) | Live close is bounded GDD-weighted `closeDayCell`; `qDayForCell` is a dead divergent duplicate. |
| 3 | Zone means | [03-zone-means.md](03-zone-means.md) | Zone means are full-footprint arithmetic means; only the field mean is acreage-weighted. |
| 4 | Uneven zones | [04-uneven-zones.md](04-uneven-zones.md) | `rollupZoneScalars` weights by acres, then its result is discarded. Geometry rows vs columns disagree. |
| 5 | Zone value | [05-zone-value.md](05-zone-value.md) | `zoneCropValues` is the live settlement authority; unvalued stands silently contribute zero. |
| 6 | Field quality and NAV | [06-field-quality-and-nav.md](06-field-quality-and-nav.md) | Zone quality scales the growing mark, but not the harvest lot; no preview/receipt reconciles the delta. |
| 7 | Live callers | [07-live-callers.md](07-live-callers.md) | `qDayRollup`/`zoneCropValues` live; `qDayForCell`/`cachedFieldRollup` test-only; scalar rollup dead. |
| 8 | Evidence and settlement | [08-evidence-settlement.md](08-evidence-settlement.md) | Static evidence supports the field chain; no tool-driven rollup-change probe exists. |

See [findings-and-fixes.md](findings-and-fixes.md) for severity-ranked findings and exact
file/symbol fixes, including the "Resolved since prior audit" subsection.

## Evidence labels

- **source-verified** — read in this checkout; every finding cites a file/symbol pair with its
  live-caller chain (no dispatcher probe was permitted for this run).
- **committed-artifact** — a committed doc or e2e spec used only as a historical lead.
- **historical** — prior report in this folder, treated as a lead and re-verified, not trusted.
- **runtime-probed** — none. Per operator instruction no tests/harnesses were run and the
  fixed-seed dispatcher probe was skipped; runtime behavior was **not** re-probed.

## Scope

Design docs read: all non-test `lat.md/*.md` (focus: `spatial-internals#Cell nutrient and
spray health`, `engine-support#Zones and spatial readers` / `#Zone commits and spatial
health`, `spatial-realism#Field zones` / `#Parallel determinism and caching`, `scoring#NAV
and outcomes`, `simulation#Tick ordering` / `#Phase clock`) plus root `README.md`. Excluded
per prompt: `lat.md/plans/**`, `lat.md/deferred/**`, `lat.md/tests/**`, `lat.md/.cache/**`.
Out of scope per guardrails: tillage physics, herd valuation, marketing, home life, succession.
