# Audit: The compound-disaster-campaign farmer

## Verdict

**Partially ready.** Compound campaigns, scheduled multi-stage shocks and a real overlap multiplier are live, but the exact `wind→hail→flood→replant-squeeze` sequence named in the prompt does not ship; no seeded year arms a campaign by default; hail/wind/replant-squeeze stages do not auto-open playbook incidents; and the `replant_field` playbook action charges money without mutating crop state.

- **Lens:** scheduled wind→hail→flood→replant-squeeze campaigns stacking hazards and amplifying overlapping events.
- **Method:** source-first. Read root `README.md`, the non-test `lat.md/` docs, then traced every cited symbol. **Runtime-probed: none** (`bun` unavailable); all claims **source-verified**.
- **Scope:** stacked-campaign response only; isolated events, irrigation hardware and marketing excluded except where the campaign changes them.

## Stage documents

| Stage | Doc | Verdict |
|---|---|---|
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Works when armed |
| 2. Schedule | [stage-2-schedule.md](stage-2-schedule.md) | **Broken** (no seeded default; wrong sequence) |
| 3. Stage progression | [stage-3-stage-progression.md](stage-3-stage-progression.md) | Partial |
| 4. Compounding | [stage-4-compounding.md](stage-4-compounding.md) | Works |
| 5. Playbooks | [stage-5-playbooks.md](stage-5-playbooks.md) | Partial |
| 6. Replant squeeze | [stage-6-replant-squeeze.md](stage-6-replant-squeeze.md) | **Broken** |
| 7. Profit | [stage-7-profit.md](stage-7-profit.md) | Unproven |

## Primary evidence

- Design: `lat.md/weather#Climate regimes`, `lat.md/events-markets#Events` and `#Event magnitude and breadth`, `lat.md/compliance-trade`, `lat.md/tool-domains`, `lat.md/tool-catalog`.
- Engine: `src/farmbench/engine/weather-compound-disasters.ts` (all three cited campaign symbols), re-exported by `src/farmbench/engine/weather.ts:1649-1656`; `src/farmbench/engine/events.ts#createEventSystem` (:290) and `#compoundEventFactor` (:813); `src/farmbench/engine/events-breadth.ts#eventMagnitude` (:56) and `#eventLossCents` (:121); `src/farmbench/engine/emergency-response.ts#INCIDENT_PLAYBOOKS` (:29).
- Tools: `src/farmbench/tools/registry/events.ts#eventsToolEntries` (:38) and `#arm_disaster_campaign` (:203); `src/farmbench/tools/registry/emergency-response.ts#emergencyResponseToolEntries` (:18).

Full ranked findings and exact fixes: [findings-and-fixes.md](findings-and-fixes.md).
