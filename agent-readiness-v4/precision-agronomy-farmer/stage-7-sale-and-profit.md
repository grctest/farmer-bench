# Stage 7 — Sale and profit (v4)

**Works.** Harvest and sale are unchanged and settle real cash. `docs/reference/scripted-year-baseline.json` records seed 1 at −478,835¢ (`profitable:false`) and seeds 2–3 at +945,707¢ / +1,469,650¢ (`profitable:true`) — 2/3 profitable; `scripts/check-reference-year.ts#PUBLISHED_PROFITABILITY_FLOOR_CENTS:13` = 1 sets only the published-flag threshold, and `:40-49` fails closed when a published flag disagrees with recomputed profit. NAV carries `sensors`/`automationAssets` buckets (NEW-1 FIXED), so information hardware no longer scores as pure loss.

**Limit.** The published reference is the whole-farm scripted driver (custom-work income included). A fresh persona-pure information ROI was **not re-probed** in v4; the v3 claim that paid information never pays for itself cannot be carried forward as a current finding, nor can a positive ROI be asserted. Fixed-cost/yield calibration remains an external-data task per `lat.md/agent-readiness.md#Final remediation pass`.

**Fix (if persona-pure ROI matters).** Publish a dedicated information-spend reference band and check it alongside the bidirectional whole-farm flag verification.
