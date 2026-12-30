# Stage 5 — Control installation

## Scope

Verify `WILDLIFE_CONTROLS` and `installWildlifeControl` charge the published cost,
enforce `MAX_WILDLIFE_CONTROLS_PER_FIELD = 4`, habituation and duration, and that a
control genuinely suppresses rabbit in the same damage math.

## Evidence

| Claim | Source symbol | Evidence class |
|---|---|---|
| Published control table | `src/farmbench/engine/wildlife.ts#WILDLIFE_CONTROLS` (line 131) | source-verified |
| Only rabbit control is `repellent` | `WILDLIFE_CONTROLS.repellent` (targets `deer, rabbit, goose`; 900¢/ac; 0.38 efficacy; 30 d; 0.009/day) | source-verified |
| Cost derived from field acres | `installWildlifeControl` lines 776–779 (`Math.max(1, Math.round(field.acres * profile.costCentsPerAcre))`) | source-verified |
| Duplicate active refusal | `installWildlifeControl` lines 765–771 (`DUPLICATE_CONTROL`) | source-verified |
| Four-active cap | `installWildlifeControl` lines 772–774 (`RECORD_CAP_EXCEEDED`) | source-verified |
| Cash guard before ledger | `installWildlifeControl` lines 780–782 (`INSUFFICIENT_FUNDS`) | source-verified |
| Economic payback guard | `installWildlifeControl` lines 819–821 (`BELOW_ECONOMIC_THRESHOLD`) | source-verified |
| Ledger posting | `installWildlifeControl` lines 825–840 (`crop_protection` debit / `cash` credit) | source-verified |
| Efficacy decay and expiry | `src/farmbench/engine/wildlife.ts#controlEfficacy` (line 363) | source-verified |
| Suppression in damage math | `wildlifeDamageRemainingForSpecies` line 501; used by `wildlifeFieldFactor` line 615 | source-verified |
| Handler defaults to enforcement | `registry/wildlife.ts` line 160 (`requireEconomicPayback: input['advisoryOnly'] !== true`) | source-verified |
| Status projection | `wildlifeControlStatus` line 342; `get_wildlife_status` lines 262–281 | source-verified |

## Trace

- **Public tool**: `install_wildlife_control` (order 91.2, `field_work`, `M/A/E`).
- **Handler**: `wildlifeToolEntries` (`registry/wildlife.ts` lines 132–178) parses
  `fieldId/field_id` and `controlId/control_id`; unknown ids → `UNKNOWN_PRODUCT`.
- **Engine**: `installWildlifeControl` (`wildlife.ts` line 752):
  1. field lookup (`UNKNOWN_FIELD`), control lookup (`UNKNOWN_PRODUCT`);
  2. retains only active controls (`controlEfficacy > 0`) and refuses duplicate active
     control (`DUPLICATE_CONTROL`) or a full 4-active set (`RECORD_CAP_EXCEEDED`);
  3. computes cost from `field.acres` × published rate, refuses `INSUFFICIENT_FUNDS`;
  4. builds observations from a fresh sighting (or hidden fallback — RAB-02), evaluates
     `wildlifeTreatmentDecision`, refuses `BELOW_ECONOMIC_THRESHOLD` when enforced;
  5. allocates `WC-*` via `uniquePrefixedId` across all fields, posts the ledger entry,
     returns the new state with the control appended.
- **Persisted state**: `field.wildlife.controls[]` (id, controlId, installedYearIndex,
  installedDay); `strictDamageGate` preserved.
- **Scheduler/Night caller**: not needed; effective immediately on the next agronomy
  tick via `wildlifeDamageRemainingForSpecies`. Controls expire by elapsed run days
  (`(yearIndex - installedYearIndex) * 365 + day - installedDay`).
- **Observation/alert**: `get_wildlife_status` reports `efficacy` (decayed), plus
  recommendations; `observe-alerts` publishes `controls[]` with `wildlifeControlStatus`
  (elapsed, daysRemaining, expired).
- **Ledger/NAV**: debit `crop_protection` / credit `cash`; cash recomputed with
  `accountBalanceCents(ledger, 'cash')`; the control is expensed (not an asset).
- **Invariants**: `invariants-extra.ts` lines 618–647 enforces cap, valid id and day in
  1..365.

## Economics of the only rabbit control

```
cost/acre      = 900¢
efficacy(day)  = max(0, 0.38 - 0.009 * elapsed)   for elapsed <= 30, else 0
day 0          = 0.38  -> remaining damage 0.62
day 30         = 0.11  -> remaining damage 0.89
day 31         = expired
mean over 30 d = 0.38 - 0.009*14.5 = 0.2495
```

So a rabbit control suppresses at most 38% of rabbit damage for 30 days, averaging
~25%, and cannot cover the 90-day vulnerable window.

## Gate result

- **Exposed / Reachable** — Pass.
- **Executed** — Pass (source): charges the published cost before state mutation; the
  unique-id helper prevents collisions.
- **Effective** — Pass for suppression (best single efficacy used, no stacking), but
  the control catalogue cannot cover the rabbit window (RAB-04).
- **Observable / Recoverable** — Partial: refusal returns a code but no enabling tool
  or missing cash (RAB-07); the payback guard reads hidden pressure on stale data
  (RAB-02).
- **Settled** — Pass: single balanced ledger entry, cost not double-posted.

## Findings

- RAB-02 (High), RAB-04 (Medium), RAB-05 (Low), RAB-07 (Low), RAB-09 (Low).
