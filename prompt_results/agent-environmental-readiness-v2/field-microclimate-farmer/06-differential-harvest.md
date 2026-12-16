# Stage 6 - Differential harvest

## What works (source-verified)

- The agent can sequence harvest per field and per zone (`harvest_field` with
  zone scope), and each field settles with its own moisture, grade and loss
  because the drydown rate and frost buffer are field-specific.
- Harvest frost gating is field-aware through the profile: two live harvest
  callers return `FROST_RISK` with an enabling tool (prompt note M4 resolved),
  and the field weather includes the frost pocket.
- Zoned harvest mints per-zone lots with ids that keep cut/zone identity
  (`L-{fieldId}-{zoneId}-{cropId}-Y{yearIndex}`, `lat.md/spatial-realism.md#Field zones`).

## Gaps for an agent

- No per-field "best harvest day" comparison exists; the agent must compute
  moisture from the profile and forecast itself (Medium decision-support gap).
- Zone-level microclimate is not modelled: the profile is per field, so zones
  within a field share it (Low).

## Verdict

**Reachable and functional**: sequencing fields changes settled moisture/grade.
