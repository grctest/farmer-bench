# Stage 1 — Orientation

Observation surfaces dated records, expiry dates and enabling refresh tools. **Works.** [source-verified]

- `buildObservation` joins alert streams including `imageryAlerts` (`src/farmbench/engine/observe-views.ts:2930`), `lettersAlerts` (`:2937`) and `consultationAlerts` (`:2937-2938`).
- `manage_imagery action:status` publishes `expiresAt`, freshness and `stale: imageryAlerts(state).length` (`src/farmbench/tools/registry/imagery.ts:65-98`); `manage_mail action:list` reports arrival, due, expiry, freshness and alerts per `lat.md/information-programs.md#Physical letters and light triage`. [committed-artifact]
- `get_advice` publishes `expiresAt`/`freshnessDays` and an `enablingTool: 'get_advice'` on the no-source read (`src/farmbench/tools/registry/info-advice.ts:343-348,609-610`).

Verdict: the agent can see dates and enabling tools before acting.
