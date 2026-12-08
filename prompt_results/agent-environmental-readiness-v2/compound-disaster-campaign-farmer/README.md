# 20 - Compound-disaster-campaign farmer

Audit of the stacked-hazard lens: are scheduled wind->hail->flood->replant
campaigns armed, sequenced, amplified and actionable through the public tool
surface?

## Verdict

**Partially functional.**

- **Technical result:** Campaigns are authored
  (`src/farmbench/engine/weather-compound-disasters.ts:37-197`), can be armed
  for a retainer (`src/farmbench/engine/events.ts:680-728`,
  `src/farmbench/tools/registry/events.ts:228-341`), and materialise as real
  events on their scheduled night (`events.ts:866-907`) with a shared compound
  factor (`events.ts:909-915`, `:1442-1448`). The factor reaches agronomy
  settlement (`src/farmbench/engine/agronomy.ts:1563`, `:2023`) and incident
  pricing (`src/farmbench/engine/emergency-response.ts:565-608`). Playbooks and
  the `open_incident` / `respond_to_incident` / `get_incident_status` tools are
  live (`src/farmbench/tools/registry/emergency-response.ts:19-118`).
- **Economic result:** Not probed at runtime. Amplification exists but is
  capped and keyed loosely (see findings); the campaign persists across years
  once armed, so its cost is not one-shot.

## Files

- [stage-01-orientation.md](stage-01-orientation.md)
- [stage-02-schedule.md](stage-02-schedule.md)
- [stage-03-stage-progression.md](stage-03-stage-progression.md)
- [stage-04-compounding.md](stage-04-compounding.md)
- [stage-05-playbooks.md](stage-05-playbooks.md)
- [stage-06-replant-squeeze.md](stage-06-replant-squeeze.md)
- [stage-07-profit.md](stage-07-profit.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

## Fixed evidence setup

seed 1 (prompt example), current ruleset, "standard diversified farm", 365
days. Runtime **not re-probed**; all claims source-verified with grep/read.

## Enhancement pass

Verdict: Partially functional -> Partially functional (unchanged after re-verification).
Counts: confirmed 6, corrected 1 (F20-4), invalidated 0, new 1 (NEW-01 Medium: re-arming overwrites the active campaign and charges a second retainer).
The status tool is now `get_disaster_campaign` (the report's `get_compound_disaster_status` name was stale).
