# Audit v2 — the compound-disaster-campaign farmer

**Verdict: Partially ready.** Core gap: campaign scheduling, overlap amplification and playbooks are now wired into the live event/settlement path, but no default seeded year or agent tool arms a campaign, the requested wind→hail→flood→replant-squeeze sequence does not exist, and playbook "claim/scout/replant" actions are cost-only labels.

Lens: scheduled wind→hail→flood→replant-squeeze campaigns stacking hazards and amplifying overlapping events, end-to-end through the public tool surface over 365 days (analysis only; no code, no `lat.md`, no live provider).

## Stage documents

1. [Orientation](stage-1-orientation.md) — campaign schedule/active-stage visibility.
2. [Schedule](stage-2-schedule.md) — is the campaign actually armed on a seeded year?
3. [Stage progression](stage-3-stage-progression.md) — hazards fire in sequence and are visible.
4. [Compounding](stage-4-compounding.md) — overlap amplification vs. summing/ignoring.
5. [Playbooks](stage-5-playbooks.md) — incident playbooks produce real response actions.
6. [Replant squeeze](stage-6-replant-squeeze.md) — time-bounded replant decision with yield consequences.
7. [Profit](stage-7-profit.md) — fixed-seed consequence and NAV.

[Findings and fixes](findings-and-fixes.md) — severity-ranked, with resolved-since-prior-audit notes.

## Key docs

`README.md`, `lat.md/weather.md#Climate regimes`/`#Work windows`, `lat.md/events-markets.md#Events`/`#Event magnitude and breadth`, `lat.md/compliance-trade.md`, `lat.md/tool-domains.md`, `lat.md/tool-catalog.md`, `lat.md/architecture.md`, `lat.md/simulation.md`, `lat.md/scoring.md`.

## Key symbols traced

- `src/farmbench/engine/weather-compound-disasters.ts#COMPOUND_DISASTER_CAMPAIGNS:36`, `#compoundDisasterSchedule:165`, `#activeCompoundDisasters:198` (re-exported by `weather.ts:1528-1535`).
- `src/farmbench/engine/events.ts#startDisasterCampaign:201`, `#createEventSystem:231` (campaign step creation at `:315-346`), `#compoundEventFactor:728`, `#eventSeverityMagnitude:88`.
- `src/farmbench/engine/events-breadth.ts#eventMagnitude:56`, `#eventLossCents:121`.
- `src/farmbench/engine/emergency-response.ts#INCIDENT_PLAYBOOKS:29`, `#applyPlaybookAssetEffect:171`, `#respondToIncident:318`, `#advanceIncidentsNight:412`.
- `src/farmbench/tools/registry/events.ts#get_disaster_campaign:145-198`; `src/farmbench/tools/registry/emergency-response.ts`; `src/farmbench/engine/observe-views.ts:923-937`.
- `src/farmbench/runner/lifecycle-drivers.ts#environmentalEventDriverState:687-693`.

## What works

Campaign helpers are live (moved to `weather-compound-disasters.ts` and re-exported), `createEventSystem` materializes scheduled steps as real `EventState` rows each night with `compoundFactor`, `compoundEventFactor` amplifies concurrent hazards, playbooks settle real cash losses and mitigate via containment, and `get_disaster_campaign` + observation expose the schedule and overlap factor.

## What is broken / missing

The persona's exact campaign is absent; only `compound_disaster_year` driver arms `hail_replant_squeeze` at day 90, with no agent tool to arm/choose a campaign. Hail/wind/replant playbook actions are ledger-only (no real scouting/claim/replant mutation). Amplification is capped at ×2 and further capped to magnitude 1, so high-severity stages do not amplify. No published compound scenario has a profitability floor.
