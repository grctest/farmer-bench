# The zone-observability farmer

Audit of FarmBench under one narrow systems lens: **zone alert cause chains and
paged reads are additive, live and data-gated**, end to end through the public
tool surface on a fixed seed.

- Prompt: `prompts/extra-prompts/observability/08-zone-observability-farmer.md`
- Seed under test: `--seed 1` (fixed)
- Evidence date: 2026-12-29
- Scope: agentic farming operations and zone observability only; home life and
  succession planning excluded.

## Verdict

**PASS — every defect flagged by the audit is now implemented and verified.**
The zone/grid/herd readers are registered, routed and callable; zone alerts are
built with structured cause chains and warn/critical severity; the briefing
mapping preserves both; cursor paging is exact and stable; zone-only crop truth
now scouts through the alert's enabling tool; legacy shapes stay additive with
no zone/pen detail; `pageAudit` is arithmetic and complete at every limit; and
the wire error contract matches the documented schema bound. Post-fix evidence
lives in [findings-and-fixes.md](findings-and-fixes.md#implementation-status)
and [verification.md](verification.md#post-fix-verification).

### Original audit verdict (2026-12-29, retained for traceability)

**PARTIAL — live and correct in the common path, blocked for the zoned-crop
shape.** The zone/grid/herd readers are registered, routed and callable; zone
alerts are built with structured cause chains and warn/critical severity; the
briefing mapping preserves both; cursor paging is exact and stable; and one
simulated day advances cleanly with the realism tick. Two defects stop it from
being fully agentic-ready:

1. **Zone-alert enabling tool dead-ends on zone-only crop truth.** A field
   planted through the zone path carries `zone.cropStand` but no
   `field.cropStand`; `scout_field` gates on `field.cropStand` and returns
   `NO_CROP`, so the `ZONE_STRESS_ALERT` enabling tool cannot run on a real
   zoned field (probe 05).
2. **The legacy data shape is not byte-identical to the module-absent shape.**
   A legacy work order with coverage still publishes `doneAcres` from the
   realism slice, and a legacy treated herd with no tracked individuals still
   raises `WITHDRAWAL_ACTIVE`; the module's own header admits both (probe 04).

Three secondary defects: `pageAudit` inside `get_zone_detail` silently truncates
at 10,000 pages (false `complete:false` for a valid cursor walk at small
limits) and recomputes an O(cells) audit on every request (probe 07); a
`limit > 25` on the wire is rejected by the generated argument schema with
`VALIDATION_ERROR` before `pagingError` can return its documented
`BATCH_TOO_LARGE` (probe 03); and zone cell paging is an acre-weighted index
projection rather than real grid membership.

## Evidence summary

| Check | Result | Class |
|---|---|---|
| Zone/grid/herd/alert tools registered and callable, seed 1 | Pass (5/5, all `OK`) | `runtime-probed` |
| `buildZoneAlerts` cause chains and severity thresholds | Pass | `runtime-probed` |
| `zoneBriefingAlerts` cause chain / nativeSeverity survive into observation | Pass | `runtime-probed` |
| `OBS_PAGE_MAX`, `paginate` clamping, `pagingError` bounds | Pass (error code caveat) | `runtime-probed` |
| Cursor walk over 2,000 cells | Pass (80 pages, 0 drops, 0 duplicates, ascending) | `runtime-probed` |
| Cursor walk / pageAudit over seed-1 80,900-cell zone | Pass at limit 25; false negative at limit 5 | `runtime-probed` |
| Legacy-shape alerts empty on clean state | Pass | `runtime-probed` |
| Legacy-shape observation byte-identical | Fail on covered work order and treated herd | `runtime-probed` |
| Zone alert → `scout_field` action settles state | Pass with field stand; fail with zone-only stand | `runtime-probed` |
| One-day live lifecycle + critical wake wiring | Pass (16.7 s/day) | `runtime-probed` |
| 365-day seed-1 year | Not re-probed (cost); committed seed-1 perf artifact cited | `source-verified` |

## Report contents

- [verification.md](verification.md) — method, probe index, evidence classes and limitations
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings with exact fixes
- [01-tool-exposure.md](01-tool-exposure.md) — are the paged zone/grid/herd tools registered and callable?
- [02-alert-source.md](02-alert-source.md) — `buildZoneAlerts` cause chains and severity
- [03-briefing-mapping.md](03-briefing-mapping.md) — `zoneBriefingAlerts` mapping into the observation
- [04-page-bounds.md](04-page-bounds.md) — `OBS_PAGE_MAX`, `paginate` and `pagingError`
- [05-cursor-walk.md](05-cursor-walk.md) — full cursor walk, exactly-once coverage and the audit cap
- [06-fidelity-split.md](06-fidelity-split.md) — legacy data shape vs realism slices
- [07-action.md](07-action.md) — acting on a zone alert and settling state
- [08-evidence-and-settlement.md](08-evidence-and-settlement.md) — one-day probe, wake wiring and year-scale evidence

## Probe artifacts

All runtime probes are under `probes/` (script, `.out`, `.err`) and were run on
seed 1 with `bun`. They are referenced by name in each stage document.

