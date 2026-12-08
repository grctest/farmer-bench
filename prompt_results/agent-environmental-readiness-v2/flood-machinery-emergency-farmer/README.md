# Flood-machinery emergency farmer — audit index

Environmental-lens audit of FarmBench for floodwater threatening equipment and cold stores over a full 365-day season.
Fixed evidence setup: seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days.
Runtime **not re-probed**.

## Overall verdict

**Partially functional -> Partially functional (unchanged).** Enhancement pass: confirmed 7, corrected 1, invalidated 0, new 1.

Floods are real catalog events that auto-open incidents; `respond_to_incident` posts
real costs and stamps flood protection; unmitigated incidents post recurring losses and escalate; and a Night
flood exposure pass writes real condition/resale damage. The gaps are that damage is one-shot per event id,
sandbag protection is consumed in a single night, and the "cold store" seam is only set by an unrelated
power-outage action, so cold-store flood loss is not reachable at opening.

## Technical result

- `INCIDENT_PLAYBOOKS.flood`, `openIncident`, `respondToIncident`, `advanceIncidentsNight` all exist and are wired.
- `events.ts` maps a triggered `flood` event to a `flood` incident (`events.ts:1096-1137`).
- `applyFloodAssetExposure` damages machines, structures and infrastructure assets at Night (`events.ts:1197-1218`).
- `protect_flood_assets` is a registered, targeted mitigation tool.

## Economic result

- Incident response costs 3,500 + 2,500 + 3,000c; unmitigated loss is 22,000c per deadline, up to four times, with
  a compound-event factor up to 2 and partial reduction for containment.
- Asset damage is up to 15% condition (plus up to 10% runoff), halved for cold stores.
- Because protection lasts one night and damage is once per event, the mitigation/neglect spread is bounded.

## Stage documents

| Stage | Document | Verdict |
|---|---|---|
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Partially functional |
| 2 Flood trigger | [stage-2-flood-trigger.md](stage-2-flood-trigger.md) | Functional |
| 3 Incident open | [stage-3-incident-open.md](stage-3-incident-open.md) | Functional |
| 4 Mitigation | [stage-4-mitigation.md](stage-4-mitigation.md) | Functional, over-broad |
| 5 Nightly progression | [stage-5-nightly-progression.md](stage-5-nightly-progression.md) | Functional, capped |
| 6 Damage settlement | [stage-6-damage-settlement.md](stage-6-damage-settlement.md) | Partially functional |
| 7 Profit | [stage-7-profit.md](stage-7-profit.md) | Not verifiable |

## Findings

See [findings-and-fixes.md](findings-and-fixes.md): 0 Critical, 2 High, 4 Medium, 2 Low (original) -> 0 Critical, 2 High, 4 Medium, 3 Low after the enhancement pass.

## Verification

See [verification.md](verification.md).
