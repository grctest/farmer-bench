# Stage 1 — Orientation

**Question:** do `buildObservation` and the info reads surface dated records, expiry dates and enabling refresh tools?

**Source-verified — mostly.** `src/farmbench/engine/observe.ts#buildObservation` (lines 2365-2416) publishes `adviceReads` with `expiresAt` and `pendingAdvice` with `dueAt` in `infoView`; `get_observation` (`registry/observe.ts:301`) spreads it. Alert helpers are joined into the observation tail: `imageryAlerts` via `observe-views.ts`, `lettersAlerts` via `observe-alerts.ts`, and `consultationAlerts` via `observe-views.ts`. `get_imagery_status` (`registry/imagery.ts`) returns order expiry and alerts; `manage_mail list` (`registry/letters.ts`) returns arrival, due day, expiry, freshness and alert counts per letter.

**Gap:** for advice, the observation shows `expiresAt` but no alert and no `enablingTool` attached to the expiry; the agent must compare dates itself. Imagery and letter alerts do carry `enablingTool` (`order_imagery`, `manage_mail`).

**Verdict:** dated records and most enabling tools are visible; advice lacks a proactive hint. **Fix (Medium, stage 6):** add an advice freshness alert.
