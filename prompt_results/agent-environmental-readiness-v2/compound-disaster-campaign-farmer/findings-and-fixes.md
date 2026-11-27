# Findings and fixes — compound-disaster-campaign farmer

Original source-verified audit of the **current** tree. Every section-4 symbol was opened and its callers/callees traced across engine, tools, runner, observation and the committed reference artifact. No code or `lat.md` was modified; no live provider was invoked. No `bun` binary was available for runtime probes, so findings rest on source tracing plus committed artifacts.

## Verdict

**Partially ready** — core gap: campaigns/compounding/playbooks are live, but no default seeded year or agent tool arms the requested campaign, the exact sequence is undefined, and playbook "claim/scout/replant" actions are cost-only labels.

## Severity summary

| Severity | Count | IDs |
|---|---|---|
| Critical | 1 | F-01 |
| High | 2 | F-02, F-03 |
| Medium-High | 2 | F-04, F-05 |
| Medium | 2 | F-06, F-07 |
| Low | 1 | F-08 |

## Findings

### F-01 — Critical — persona campaign absent and no agent-facing way to arm any campaign
- **Evidence:** `src/farmbench/engine/weather-compound-disasters.ts#COMPOUND_DISASTER_CAMPAIGNS:36-162` defines `derecho_recovery`, `wet_spring_chain`, `hail_replant_squeeze`, `wind_derecho_chain` — none is wind→hail→flood→replant_squeeze. `src/farmbench/engine/events.ts#startDisasterCampaign:201-214` is called only by the `compound_disaster_year` driver (`src/farmbench/runner/lifecycle-drivers.ts:692-693`). No tool accepts `campaignId`/`startDay`; `src/farmbench/tools/input-schema-fallbacks.ts` has no such keys.
- **Why it blocks:** the agent cannot see or choose the campaign on a seeded run; the whole lens has nothing to act on by default.
- **Fix:** add a `wind_hail_flood_replant` campaign with offset stages; add an `arm_disaster_campaign` tool calling `startDisasterCampaign` with schema keys `campaignId`/`startDay`; seed it for a dedicated fixed-seed scenario.

### F-02 — High — playbook scout/claim/replant actions are ledger-only
- **Evidence:** `src/farmbench/engine/emergency-response.ts#applyPlaybookAssetEffect:171-206` handles only flood (`move_machinery`, `sandbag`) and power (`check_cold_chain`). `respondToIncident:318-409` charges costs and records actions; hail/wind `scout_stand`, `file_claim`, `secure_structures` and `replant_squeeze` `get_replant_advice`, `order_seed`, `replant_field` make no state mutation beyond cash/containment.
- **Why it blocks:** "real response actions (scouting, claims, replanning)" (prompt Stage 5) are nominal; correct play does not change crop outcome.
- **Fix:** dispatch `file_claim` to the insurance claim seam, `scout_stand` to a scouting observation, `replant_field` to a real replant work order via `registry-work-order-planting.ts`.

### F-03 — High — no published fixed-seed campaign counterfactual/profitability floor
- **Evidence:** `docs/reference/scripted-year-baseline.json` has 12 mechanic scenarios, none for compound disasters; `src/farmbench/runner/lifecycle-drivers.ts#DRIVER_BANDS:372-376` gives only a provisional 0.3–3 ratio band; seed 1 at `:16-23` is `profitCents: -470673`.
- **Why it blocks:** no proof that stacked-hazard response moves NAV or wins on the mandated seed.
- **Fix:** publish a careful-vs-control campaign mechanic scenario with a profitability floor and NAV delta.

### F-04 — Medium-High — amplification capped to irrelevance for high-severity stages
- **Evidence:** `src/farmbench/engine/events.ts#compoundEventFactor:728-734` reaches ×2 at n=5, but `eventSeverityMagnitude:88-97` clamps the amplified base to 1; most campaign steps are `high` (≥0.75) or `medium` (≥0.4). `eventLossCents` with `compoundFactor` is used only for `fire` repairs (`events.ts:361-386`).
- **Why it blocks:** overlapping campaign hazards do not amplify the cash loss the agent is trying to mitigate.
- **Fix:** raise the magnitude ceiling for compound events or route all campaign-stage losses through `eventLossCents({..., compoundFactor})`.

### F-05 — Medium-High — squeeze event has no causal replant consequence
- **Evidence:** the `replant_squeeze` step becomes an `EventState` (`events.ts:315-346`) but no consumer thins a stand or closes a planting window. `timing-curves.ts#replantTriggered:410`/`#replantEconomics:620` are live in `crop-zones.ts:672,1310` and `registry-work-order-planting.ts:289`, yet the campaign never invokes them.
- **Why it blocks:** `get_replant_advice` (`observability.ts:1261-1290`) reports no trigger, so there is no time-bounded decision with yield consequence.
- **Fix:** apply crusting/emergence loss on the squeeze step; derive the incident deadline from the crop's planting window; make `replant_field` create the work order.

### F-06 — Medium — event magnitude coverage gaps and lost numeric severity
- **Evidence:** `src/farmbench/engine/events-breadth.ts#eventMagnitude:56-60` has no bands for `derecho`/`power_outage`/`fuel_shortage`; `EVENT_MAGNITUDE_CEILING` is unused at magnitude sites (`:166`). Campaign steps' numeric `severity` (`weather-compound-disasters.ts:187`) is reduced to a coarse band on the event (`events.ts:336-341`).
- **Why it blocks:** the agent cannot reliably grade each stage or distinguish 0.55 vs 0.75 severity.
- **Fix:** add all campaign-kind magnitude bands, enforce the ceiling, and persist `severity01` on `EventState`.

### F-07 — Medium — incidental overlaps and no campaign alert
- **Evidence:** non-campaign events roll independently (`events.ts:246-313`), inflating `activeHazardCount`; `buildObservation` carries campaign data but `src/farmbench/engine/observe-alerts.ts` has no `campaignAlerts()` (contrast `incidentAlerts` in `emergency-response.ts:470-496`).
- **Why it blocks:** the visible factor may reflect unrelated noise, and stages can land before the agent looks.
- **Fix:** count campaign steps separately for the displayed factor; add a `campaignAlerts()` entry with `enablingTool: 'get_disaster_campaign'`.

### F-08 — Low — late playbook actions cost more without extra effect
- **Evidence:** `respondToIncident:334-335` charges `costCents*1.5` when escalated, but containment fraction (`:161-168`, `:429-432`) is unchanged.
- **Why it blocks:** a purely punitive price with no distinct mechanic; minor.
- **Fix:** make escalation reduce containment or add a distinct late-penalty mechanic.

## Resolved since the prior audit

- **Dead campaign helpers (old F-01):** fixed — helpers live in `weather-compound-disasters.ts:36-209`, re-exported at `weather.ts:1528-1535`, and called by `events.ts:317` and the tools.
- **Persona campaign absent (old F-01, part):** partially fixed — `hail`/`wind`/`replant_squeeze` kinds and two relevant campaigns added, but not the exact requested sequence (F-01 here).
- **`compoundEventFactor` uncoupled (old F-02):** fixed — called at `events.ts:352`, persisted on events, feeds settlement/outage/damage/market paths.
- **No campaign observation/tool (old F-03):** fixed — `get_disaster_campaign` (`events.ts registry:145-198`) and `externalities.campaignId/compoundFactor` (`observe-views.ts:923-937`).
- **No driver (old F-04):** fixed — `compound_disaster_year` driver and band (`lifecycle-drivers.ts:200-205,372-376,692-693`).
- **Playbooks lack hail/wind/replant kinds (old F-05):** fixed — `INCIDENT_PLAYBOOKS` now has all three (`emergency-response.ts:94-143`) and auto-opening from hazards (`events.ts:487-503`); action effects remain limited (F-02 here).
- **Magnitude descriptive only (old F-06):** partially fixed — `eventSeverityMagnitude` reaches real physics; band gaps remain (F-06 here).
- **No time-bounded replant squeeze (old F-07):** partially fixed — deadline exists; causal stand damage absent (F-05 here).
- **No fixed seed profitable / no driver (old F-08):** partially fixed — driver added; no published profitability floor (F-03 here).

## Recommended fix order

1. **F-01** (campaign definition + arming tool + seeded scenario) — makes the lens reachable at all.
2. **F-02** (real scouting/claim/replant effects) — makes response functional.
3. **F-05** (causal squeeze → stand → replant decision) — completes the campaign's final stage.
4. **F-04** (amplification reaches cash) — makes stacking consequential.
5. **F-03** (published counterfactual/profit floor) — proves the edge pays.
6. **F-06 / F-07 / F-08** — magnitude fidelity, alerts, escalation cleanup.
