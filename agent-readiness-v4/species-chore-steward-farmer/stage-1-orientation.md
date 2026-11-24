# Stage 1 — Orientation (v4)

**Intended behavior (lat.md).** The agent should see which herds are eligible, which chores are due and what each chore costs/effects before acting (`lat.md/livestock-systems.md#Species-specific husbandry`).

**Works now.** `get_species_status` is a read-only tool returning per-herd `kind`, `eggsCollectedDozens`, last-chore stamps and a `due` count; the seed-1 probe returned `due: 2` after one egg collection. Exported schemas expose `herdId`, `choreId`, `speciesId`, `controlId`, `permit`; `get_herd_status` is richer than v3 with `care.reasons` and reserve alerts.

**Broken / missing.** `speciesChoreAlerts` are registration-gated and hide cost/health effects (SC-06), so a new herd's due chores are invisible until it is registered, and even then the alert carries only a label. No observation field reports litter condition or chore consequences.

**Exact fixes.** Emit alerts for eligible unregistered herds with `enablingTool: 'register_species_detail'`, include `costCents`/`healthDelta`/`intervalDays`/`daysSince`/`choreId`, and add litter state to the herd projection.
