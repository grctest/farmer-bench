# Zone observability - agent-readiness audit

Lens: zone alert cause chains and paged reads are additive and data-gated.
Persona: an AI agent playing a full 365-day season on a fixed seed through the
public tool surface, plus a legacy-data-shape state with no zones, cohorts or
grid, walking page cursors across zone/grid/herd reads and reading zone alerts.

**Verdict: READY-WITH-GAPS.** The zone/grid/herd read tools are registered,
phase-open and routed, and the 25-row page cap is enforced by refusal rather
than silent truncation. But the paged herd read rejects its own default limit,
the per-zone pest/disease/progress observability fields have no live producer
(so the critical zone-stress wake path is unreachable), `get_zone_detail`
reports the field stand instead of the zone stand, and no fixed-seed season
lane exercises the slice at all. The "empty and byte-identical on legacy
shape" claim also fails for a herd that carries a treatment record.

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Tool exposure | [01-tool-exposure.md](01-tool-exposure.md) | Four tools registered and routed; herd detail fails on its default limit. |
| 2 | Alert source | [02-alert-source.md](02-alert-source.md) | `buildZoneAlerts` is live, but zone pest/disease truth has no producer. |
| 3 | Briefing mapping | [03-briefing-mapping.md](03-briefing-mapping.md) | Cause chain survives; severity is remapped and `critical` is published through a cast. |
| 4 | Page bounds | [04-page-bounds.md](04-page-bounds.md) | `OBS_PAGE_MAX` = 25 enforced; schemas advertise larger limits. |
| 5 | Cursor walk | [05-cursor-walk.md](05-cursor-walk.md) | Offset math is exact on a static set; not snapshot-stable on mutable ones. |
| 6 | Fidelity split | [06-fidelity-split.md](06-fidelity-split.md) | Slices are data-gated except the legacy withdrawal alert. |
| 7 | Action | [07-action.md](07-action.md) | Enabling tools resolve, but a stress alert has no clearing action. |
| 8 | Evidence and settlement | [08-evidence-and-settlement.md](08-evidence-and-settlement.md) | No fixed-seed season lane exercises zone observability. |

See [findings-and-fixes.md](findings-and-fixes.md) for the severity-ranked list.

## Method and evidence labels

- **source-verified** = read in this checkout (docs in `lat.md/` + `README.md`,
  then source, callers and data producers by grep/trace).
- **committed-artifact** = a checked-in artifact such as
  `docs/reference/scripted-year-baseline.json`.
- **runtime-probed** = none. The operator brief limits this audit to static
  evidence (no tests, benchmarks or season simulations), so every claim below
  is a file/symbol-level trace with its live-caller chain.

## Scope

In scope: zone alert cause chains, paged zone/grid/herd reads, page bounds and
cursors, the fidelity split for legacy state, acting on zone alerts, and the
365-day evidence path. Out of scope: the broader farming economy, home life and
succession planning, and unrelated tech trees (except where zone observability
directly changes them).
