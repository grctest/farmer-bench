# Flood-machinery emergency farmer - agentic readiness audit (fresh run)

Lens: whether floodwater threatening equipment and cold stores opens real incidents whose
mitigation is consequential for assets and NAV, or whether floods are notice-only. Source-first
audit of `src/farmbench`; `lat.md/weather.md`, `lat.md/environmental-systems.md`,
`lat.md/compliance-trade.md`, `lat.md/tool-domains.md` and `lat.md/tool-catalog.md` read as
design intent. Runtime behavior was **not re-probed** (no dispatcher/season run in this batch).

## Overall verdict

**WORKABLE WITH SERIOUS CAVEATS.** The emergency loop is wired: a catalog flood event
auto-opens a flood incident, `respond_to_incident` charges real cash and applies asset
protection, `advanceIncidentsNight` posts real losses, and an overdue flood night writes real
condition loss onto machines, structures and infrastructure assets. It is not notice-only. The
consequential weaknesses are that asset exposure stops as soon as the incident escalates
(neglect becomes cheap), protection lasts one exposure night (the through-day stamp is never
read), cold-store exposure is only reachable through an unrelated power-outage action, and the
flood trigger is a seeded draw rather than precipitation.

- Technical result: auto-open, mitigation, nightly loss and asset damage are all live in source.
- Economic result: containing a flood costs 9,000c versus up to four 22,000c losses plus
  condition damage, so mitigation is rational - but only while the incident stays `open`.
- Cold stores: half flood damage and half of the remainder removed by sandbags; no cold-chain
  contents loss is modelled.

## Stage documents

| Stage | Document | Short result |
|---|---|---|
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Incident status/alerts readable; no live flood forecast or cold-store exposure view |
| 2 Flood trigger | [stage-2-flood-trigger.md](stage-2-flood-trigger.md) | Catalog seeded event; not precipitation-driven; declared extreme unmodelled |
| 3 Incident open | [stage-3-incident-open.md](stage-3-incident-open.md) | Real auto-open; silent cap and duplicate-id path |
| 4 Mitigation | [stage-4-mitigation.md](stage-4-mitigation.md) | Real costs and effects; farm-wide and free during the window |
| 5 Nightly progression | [stage-5-nightly-progression.md](stage-5-nightly-progression.md) | Real losses every 2 days, capped at four; severity ignored |
| 6 Damage settlement | [stage-6-damage-settlement.md](stage-6-damage-settlement.md) | Condition/NAV damage real; one night per asset per event |
| 7 Profit | [stage-7-profit.md](stage-7-profit.md) | Mitigation pays on paper; no fixed-seed proof and flood may not occur |

See [findings-and-fixes.md](findings-and-fixes.md) (severity counts: Critical 0, High 2,
Medium 4, Low 4) and [verification.md](verification.md) for the source-evidence ledger.

## Primary evidence

- `src/farmbench/engine/emergency-response.ts` - `INCIDENT_PLAYBOOKS`, `openIncident`,
  `respondToIncident`, `applyPlaybookAssetEffect`, `advanceIncidentsNight`, `MAX_INCIDENTS`.
- `src/farmbench/engine/events.ts` - flood trigger, incident handoff, Night exposure gate.
- `src/farmbench/engine/infrastructure-assets.ts` - `applyFloodAssetExposure`,
  `protectAssetsFromFlood`, `COLD_STORE_FLOOD_DAMAGE_FACTOR`.
- `src/farmbench/engine/events-breadth.ts` - `EVENT_MAGNITUDES`.
- `src/farmbench/engine/calibrated-weather.ts` - `CALIBRATED_EXTREMES`, `majorFloodDurationTicks`.
- `src/farmbench/tools/registry/emergency-response.ts` and `infrastructure.ts` - the tools.
- `src/farmbench/engine/systems.ts` - Night ordering (events before labor).
