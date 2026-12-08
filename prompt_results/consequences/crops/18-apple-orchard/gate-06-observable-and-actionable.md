# Gate 6 — Observable and actionable

Run identity: seed 1, standard, full observability. Runtime not re-probed.

| Alert / status | Content | Evidence |
|---|---|---|
| Block view | age, years-to-bearing, crop load, stand health, disease, last prune/thin, next tool | `perennialBlockView` `:1327` |
| Overdue care | `perennial:<kind>:<fieldId>` with expected window, next open day, enabling tool, severity (late >30 d) | `perennialBlockAlerts` `:1394`; surfaced at `observe-views.ts:3401` |
| Status tool | `get_perennial_status` (years-to-bearing, horizon payback warning) | `tools/registry/perennial-blocks.ts` |
| Profiles | `get_perennial_profiles` | same |

Alerts disclose ids, windows and enabling tools. **Verdict: pass (source-verified).**
Enhancement pass caveats: `nextTool` ignores bearing age and advertises harvest on a juvenile block (NEW-05);
`nextOpenYearIndex` is one year late for wrap dormant windows (NEW-06).
