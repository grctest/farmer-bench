# Audit: flood-machinery emergency farmer (v2)

**Verdict: Partially ready.** Flood events now auto-open incidents, response actions physically protect assets, unmitigated floods damage exposed machines/structures nightly, and containment is partial + recoverable. The remaining gap is that floodwater is still a catalog probability rather than a weather-driven hazard, the calibrated extreme/magnitude tables are unwired, and no counterfactual proves mitigation pays.

**Lens:** floodwater threatening equipment and cold stores; the edge is opening and mitigating incidents before water damages assets. Scope excludes crop yields, herd production and marketing except where a flood decision changes them.

**Method:** original source re-analysis of the current tree; non-test `lat.md/*.md` + root `README.md` for intent. No source/lat.md changes, no live model provider. `bun` is unavailable, so claims are source-verified; profit evidence is the committed reference artifact.

## Stage documents

1. [Orientation](stage-1-orientation.md)
2. [Flood trigger](stage-2-flood-trigger.md)
3. [Incident open](stage-3-incident-open.md)
4. [Mitigation](stage-4-mitigation.md)
5. [Nightly progression](stage-5-nightly-progression.md)
6. [Damage settlement](stage-6-damage-settlement.md)
7. [Profit](stage-7-profit.md)

## Key design docs

- `lat.md/weather.md#Climate regimes` — calibrated extremes and compound campaigns.
- `lat.md/environmental-systems.md#Environmental readiness integration` — flood incidents and structure damage settle in a 365-day run.
- `lat.md/compliance-trade.md#Compliance filings` — incident reporting consequences.
- `lat.md/events-markets.md#Events`, `#Event magnitude and breadth` — event magnitude and loss bands.
- `lat.md/tool-domains.md#Schema fallbacks`, `lat.md/tool-catalog.md#Info, compliance, and systems`.

## Key source symbols

`emergency-response.ts#INCIDENT_PLAYBOOKS` (src/farmbench/engine/emergency-response.ts:29), `#openIncident` (:265), `#respondToIncident` (:318), `#advanceIncidentsNight` (:412), `#applyPlaybookAssetEffect` (:171); `events.ts` flood→incident handoff (`src/farmbench/engine/events.ts:474-503`) and nightly exposure (`:540-559`); `infrastructure-assets.ts#applyFloodAssetExposure` (`src/farmbench/engine/infrastructure-assets.ts:461`); `calibrated-weather.ts#CALIBRATED_EXTREMES` (`src/farmbench/engine/calibrated-weather.ts:282`).

## Bottom line

**Works:** real incident records/notices; auto-open on flood onset; playbook actions mutate `floodSafe`/`floodProtected`; partial containment scales loss; late response allowed at 1.5× cost; exposed assets lose condition/resale nightly; playbook ids and enabling tools are returned by tools and surfaced in observation.

**Broken for an agent:** no floodwater state or rain-driven inundation; `CALIBRATED_EXTREMES.major_flood` bands and `EVENT_MAGNITUDES.flood` are dead; no pre-flood risk/at-risk-asset observation; nightly loss is one-shot then locked; no mitigation-vs-neglect NAV counterfactual.

See [findings-and-fixes.md](findings-and-fixes.md) for the ranked list and fix order.
