# Stage 6 — Observation and alerts

## Scope

Verify that `wildlifeObservation` (max age 30 days, 12 per field), `wildlifeAlerts` and `buildObservation` disclose the species, pressure, threshold, active controls and the next enabling tool.

## Stage verdict

**Partially functional.** Discovery is strong: the top-level observation publishes the full control catalogue, each scouted field publishes the noisy pressures, thresholds, species windows and installed controls, and alerts name the next enabling tool. Two gaps remain: the per-field projection also publishes an exact hidden `fieldFactor`, and the status tool falls back to hidden pressure on stale sightings (WLD-GOOSE-02). Alerts also do not include a threshold value or a stale re-scout nudge.

## Evidence matrix

| Gate | Exact source | Observation | Evidence class | Pass |
|---|---|---|---|---|
| Scouting record bounds | `wildlife.ts#recordWildlifeObservation` lines 879–886 | prunes records older than 30 days; rejects at 12 | source-verified | yes |
| Stale determination | `freshWildlifeObservation` lines 624–639 | newest record with `0 <= age <= 30` | source-verified | yes |
| Status honesty | `observedWildlifePressureStatus` lines 677–713 | stale returns `pressure: null`, `stale: true`, bounded age and confidence | source-verified | yes |
| Confidence | `wildlifeObservationConfidencePct` lines 662–669 | 100 at age 0 → 0 at the 30-day boundary | source-verified | yes |
| Noisy estimates | `wildlifeObservation` lines 278–315 | ±0.25 noise, 0..1 clamp, all-zero stays zero | source-verified | yes |
| Catalogue in observation | `observe.ts` lines 870–897 | controls, targets, cost, efficacy, persistence, per-species threshold and flock phase; `enablingTool: install_wildlife_control` | source-verified | yes |
| Per-field projection | `observe-alerts.ts#fieldDecisionProjection` lines 4479–4590 | species, pressure, vulnerable window, threshold control, exposure days, controls, `enablingTool: get_wildlife_status` | source-verified | mostly yes |
| Exact hidden factor | `observe-alerts.ts` line 4586; `registry/wildlife.ts` line 219 | `fieldFactor: wildlifeFieldFactor(...)` exact | source-verified | **no (WLD-GOOSE-02)** |
| Species alert | `wildlife.ts#wildlifeAlerts` lines 920–971 | fresh observed pressure ≥ 0.3: species id, pressure %, severity, `enablingTool` (`scout_wildlife` or `install_wildlife_control`) | source-verified | yes |
| Complaint alert | `wildlifeCropDamageComplaint` lines 716–729 | fresh pressure ≥ 0.55, `kind: 'crop_damage'` | source-verified | yes |
| Night complaint caller | `community.ts` lines 1343–1362 | bounded `MAX_WILDLIFE_CROP_DAMAGE_COMPLAINTS_PER_NIGHT = 1` | source-verified | yes |
| Observation fan-in | `observe-views.ts` lines 7610–7616 | `wildlifeAlerts` wrapped as `advisory-projection`, `settlementInput: false` | source-verified | yes |

## Complete trace

- **Public tool / action.** `scout_wildlife` writes one noisy observation; `get_wildlife_status` reads it back with `observedPressure`, age, stale, `lastObservation` and controls. `buildObservation` publishes both the top-level `wildlife` catalogue and the per-field `wildlifeObservation` block.
- **Schema.** `scout_wildlife` and `get_wildlife_status` have generated closed schemas including `fieldId`/`field_id`; no required array.
- **Registration / availability.** `scout_wildlife` is `M/A/E`; `get_wildlife_status` is `*`; both are provider-visible.
- **Engine mutation.** `recordWildlifeObservation` appends and prunes; `installWildlifeControl` writes the seam; `get_wildlife_status` is read-only.
- **Scheduler / tick caller.** Alerts are projected each observation build (after the tick chain). Night complaints flow through `communityComplaintsNight` (finance-night) via `wildlifeCropDamageNightSignals` in `community.ts`.
- **Persisted state / invariants.** `field.wildlife.observations` ≤ 12, values 0..1, control ids valid.
- **Observation disclosure content.** Species: `id`, `name`, `pressure` (null when stale), `vulnerableToday`, `vulnerableFromDay`, `vulnerableToDay`, `peakDay`, `daysUntilWindow`, `daysLeftInWindow`, `daysUntilPeak`, `exposureDays`, `damageRemaining`, `threshold {pressure, controlId, controlName, controlCostCentsPerAcre, controlEfficacyPct, controlTargetsOnlySpecies}`. Controls: decayed efficacy, elapsed/remaining days, habituation, expired. Next tool: `enablingTool: get_wildlife_status` on the field block and `install_wildlife_control` in the catalogue/alerts.
- **Ledger / NAV.** No posting for observation; alerts are advisory and marked `settlementInput: false`.

## Observations / gaps

- The status tool does not itself return an `enablingTool` or a "re-scout" hint when `staleObservation` is true; the agent must infer that `scout_wildlife` is the recovery path (the description mentions it, but the payload does not).
- `wildlifeAlerts` skips a field once its sighting is older than 30 days, even though hidden damage continues; there is no proactive re-scout alert. The per-field observation still reports `stale: true` and `pressure: null`, so the state is discoverable if the agent inspects the block.
- Neither the alert nor the status includes a threshold value; only the observation projection does. This is acceptable for an alert, but it means the alert alone cannot be used to judge whether the pressure justifies a control. See [findings-and-fixes.md](findings-and-fixes.md) WLD-GOOSE-02 and WLD-GOOSE-09.
