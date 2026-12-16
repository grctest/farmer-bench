# Zone observability - agent-readiness audit

Lens: zone alert cause chains and paged reads are additive and data-gated.
Persona: an AI agent on a fixed-seed (`--seed 1`) season, also run against a
legacy-data-shape state with no zones, cohorts or grid, walks page cursors across
a large zone set and reads zone alerts.

**Verdict: READY-WITH-GAPS.** Zone alerts are built from live zone/pen truth and paging clamps and validates correctly; legacy shapes produce empty slices. The cause chain is flattened into a message string (not structured), and offset cursors can skip or duplicate rows when state changes between pages.

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Tool exposure | [01-tool-exposure.md](01-tool-exposure.md) | Paged reads registered across domains. |
| 2 | Alert source | [02-alert-source.md](02-alert-source.md) | `buildZoneAlerts` over orders, zones, herds. |
| 3 | Briefing mapping | [03-briefing-mapping.md](03-briefing-mapping.md) | Chain kept in text; critical downgraded. |
| 4 | Page bounds | [04-page-bounds.md](04-page-bounds.md) | `OBS_PAGE_MAX` 25 enforced. |
| 5 | Cursor walk | [05-cursor-walk.md](05-cursor-walk.md) | Offset pages; stable only if rows are. |
| 6 | Fidelity split | [06-fidelity-split.md](06-fidelity-split.md) | Empty without zone/pen detail. |
| 7 | Action | [07-action.md](07-action.md) | Alerts carry enabling tools. |
| 8 | Evidence and settlement | [08-evidence-and-settlement.md](08-evidence-and-settlement.md) | No committed cursor-walk probe. |

See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence labels

**source-verified** = read in this checkout; **committed-artifact** = committed
doc/artifact; **runtime-probed** = none (no targeted test was indispensable);
**historical** = CHANGELOG/lat.md past change.
