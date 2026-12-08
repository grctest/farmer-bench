# The zone-observability farmer

Audit of the narrow slice: **zone alert cause chains and paged reads work in realism while standard stays unchanged.**

- Prompt: `prompts/extra-prompts/observability/08-zone-observability-farmer.md`
- Fixed setup: seed 42 (probe would use `--seed 1`), current ruleset, opening scenario "standard diversified farm", horizon 365 days.
- Runtime: **not re-probed** (no dispatcher probe; no `bun test`/check chain/`lat` CLI). Evidence is source-verified.

## Overall verdict

**Partially functional -> Partially functional (unchanged).** Cause chains and severity survive from `buildZoneAlerts` into `zoneBriefingAlerts`, paging enforces `OBS_PAGE_MAX` and computes `nextCursor` without an off-by-one, and the zone slice is structurally empty when a field has no zones. The gap is the framing: the repository has no standard/realism toggle any more, so "run both a realism and a standard seed and confirm standard is byte-identical" cannot be exercised as described; the split is a legacy no-zones path. Paging is also snapshot-less. The enhancement pass adds one source-verified defect: the critical `WITHDRAWAL_ACTIVE` zone alert never clears after the withdrawal period lapses.

## Enhancement pass

Re-verified against current `src/farmbench` (source-verified only; runtime not re-probed). Counts: **3 confirmed / 0 corrected / 0 invalidated / 1 new**. Findings: [findings-and-fixes.md](./findings-and-fixes.md#enhancement-pass-summary). The verdict is unchanged; NEW-01 was added and the legacy `standard` naming was re-confirmed as non-selectable.

## Technical vs economic result

- **Technical:** zone cause chains and paging are real and correct within a stable snapshot; the standard/realism fidelity split is a legacy concept, not a selectable mode.
- **Economic:** out of scope for this lens; not re-probed.

## Document index

| File | Stage (prompt §3) |
|---|---|
| [stage-01-tool-exposure.md](./stage-01-tool-exposure.md) | 1 Tool exposure |
| [stage-02-alert-source.md](./stage-02-alert-source.md) | 2 Alert source |
| [stage-03-briefing-mapping.md](./stage-03-briefing-mapping.md) | 3 Briefing mapping |
| [stage-04-page-bounds.md](./stage-04-page-bounds.md) | 4 Page bounds |
| [stage-05-cursor-walk.md](./stage-05-cursor-walk.md) | 5 Cursor walk |
| [stage-06-fidelity-split.md](./stage-06-fidelity-split.md) | 6 Fidelity split |
| [stage-07-action.md](./stage-07-action.md) | 7 Action |
| [stage-08-evidence-settlement.md](./stage-08-evidence-settlement.md) | 8 Evidence and settlement |
| [findings-and-fixes.md](./findings-and-fixes.md) | Severity-ranked findings |
| [verification.md](./verification.md) | Evidence, queries, limits |

## Design sources

- `lat.md/engine-support.md#Zones and spatial readers` (lines 67-73): pagination, zone NAV, `zoneBriefingAlerts`.
- `lat.md/spatial-realism.md#Field zones` (lines 7-13): field zones, 1..6 per field.
- `lat.md/spatial-realism.md` (lines 3-5): single realism mode, no standard/realism toggle.
