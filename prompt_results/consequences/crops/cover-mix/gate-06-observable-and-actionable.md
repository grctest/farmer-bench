# Gate 6 — Observable and actionable

Run identity: seed 1, standard, full observability, 365-day horizon. Runtime not re-probed.

| Alert | Content | Evidence |
|---|---|---|
| Unterminated companion | `intercrop:<fieldId>` event with severity and enabling tool | `intercropping.ts:540` |
| Cut window | `forageCutWindow`, `enablingTool: manage_forage` | `registry-work-order-forage.ts:312` |
| Weed/resistance/carryover | published from application-constraints via `get_field_status` | `lat.md/crops.md:15` |
| Frost (cover) | `FROST_CROP_HARDINESS_C` path | `water-rights.ts` |

Alerts disclose cause, field id and enabling tool. Seed-set risk is surfaced
through the intercrop alert while the stand is unterminated. **Verdict: pass (source-verified for intercrop alert).**
