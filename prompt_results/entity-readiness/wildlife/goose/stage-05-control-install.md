# Stage 5 — Control installation

## Scope

Verify that `WILDLIFE_CONTROLS` and `installWildlifeControl` charge the published cost, enforce the four-control cap, habituation and duration, and that an installed control genuinely suppresses `goose` in the same damage math.

## Stage verdict

**Partially functional.** Cost, cap, duplicate refusal, decay/expiry and suppression are implemented and used by the live damage path. The payback guard (default on) is driven by the miscalibrated threshold from stage 3, so it admits economically losing purchases; and the install payback fallback uses hidden pressure on a stale sighting (WLD-GOOSE-01/02). `enforcePayback` is also accepted by the schema but silently ignored (WLD-GOOSE-04).

## Evidence matrix

| Gate | Exact source | Observation | Evidence class | Pass |
|---|---|---|---|---|
| Goose controls | `WILDLIFE_CONTROLS` (wildlife.ts, line 131) | `bird_netting` (3,400¢/ac, 0.70, 120d, 0.0005/day), `repellent` (900¢/ac, 0.38, 30d, 0.009/day) both target `goose` | source-verified | yes |
| Published cost | `installWildlifeControl` lines 775–781 | `max(1, round(field.acres × costCentsPerAcre))`; cash pre-check | source-verified | yes |
| Ledger posting | lines 806–818 | debit `crop_protection`, credit `cash`, `finance.cashCents = accountBalanceCents(ledger,'cash')` | source-verified | yes |
| 4-control cap | lines 766–774 | counts only controls with `controlEfficacy > 0`; `RECORD_CAP_EXCEEDED` | source-verified | yes |
| Duplicate refusal | lines 769–771 | active same `controlId` → `DUPLICATE_CONTROL` before ledger | source-verified | yes |
| Habituation / expiry | `controlEfficacy` lines 363–382 | `max(0, round((efficacy − elapsed × habituationPerDay) × 1000)/1000)`, 0 after `persistenceDays` | source-verified | yes |
| Suppression in damage | `wildlifeDamageRemainingForSpecies` lines 501–520 | `remaining = min(remaining, 1 − efficacy)` per targeted active control; never stacks below best single efficacy | source-verified | yes |
| Tool payback default | `registry/wildlife.ts` line 160 | `requireEconomicPayback: advisoryOnly !== true`; below-threshold → `BELOW_ECONOMIC_THRESHOLD` before ledger | source-verified | yes structurally |
| Schema | `schemaWithExtraArgs('install_wildlife_control', …, {advisoryOnly})` | `advisoryOnly` admitted; `controlId`/`fieldId` from JSON fallback table | source-verified | yes |
| Extra ignored arg | `input-schema-fallbacks.ts` lines 113–118 | `enforcePayback` / `enforce_payback` accepted but never read; not echoed as ignored | source-verified | **no (Low)** |
| Stale-sighting fallback | `wildlife.ts` lines 782–793 | when no fresh sighting, payback uses `wildlifePressure(options.seed …)` (hidden truth) | source-verified | **no (High)** |
| Permanence | `field.wildlife.controls` in `field-state.ts` (lines 350–369) | bounded to ≤ 4 active by invariant | source-verified | yes |

## Complete trace

- **Public tool / action.** `install_wildlife_control`, order 91.2, domain `field_work`, phase `M/A/E`. Schema: hand-written closed schema via `schemaWithExtraArgs` containing `advisoryOnly` plus the generated fallback inventory (`fieldId`/`field_id`, `controlId`/`control_id`, `enforcePayback`/`enforce_payback`, etc.). No `required` array (`REQUIRED_TOOL_ARGS` has no entry).
- **Registration / availability.** Non-placeholder; `availableToolsForState` exposes it in morning/afternoon/evening with no state prerequisite.
- **Handler.** `registry/wildlife.ts#wildlifeToolEntries` lines 147–177: reads `fieldId`, `controlId`, rejects unknown control via `isWildlifeControlId` → `UNKNOWN_PRODUCT`, then calls `installWildlifeControl(...)` with `requireEconomicPayback` and `seed: context?.seed ?? 'farmbench'`.
- **Engine mutation.** `installWildlifeControl`: field lookup, active-control dedupe, cap, cost, cash check, `wildlifeTreatmentDecision`, unique id (`uniquePrefixedId('WC', taken)`), `postLedgerEntry`, replacement field with appended `WildlifeControlRecord`. The expired controls are filtered out of the stored array on install.
- **Scheduler / tick caller.** No scheduler/work-order binding — controls are instant paid installs. The effect is applied every agronomy tick through `wildlifeFieldFactor` → `wildlifeDamageRemainingForSpecies`.
- **Persisted state / invariants.** `field.wildlife.controls` with `{id, controlId, installedYearIndex, installedDay}`; `assertCropAnimalCareState` enforces ≤ 4, valid control id and day 1..365.
- **Observation / alert.** `get_wildlife_status` reports installed controls with decayed efficacy, `economicThreshold`, `economicPayback` and totals. `wildlifeAlerts` tells the agent to `scout_wildlife` when a control is active, `install_wildlife_control` otherwise. The top-level observation publishes the control catalogue.
- **Ledger / NAV.** Balanced ledger entry: expense `crop_protection`, credit `cash`; `finance.cashCents` recomputed from the ledger; no NAV asset is created for a control.

## Suppression math check

For goose, at pressure `p`, `wildlifeFieldFactor` daily damage before control is `min(0.18, p × 0.03)`. With `repellent` active, `remaining = 1 − 0.38 = 0.62`, so damage is `p × 0.03 × 0.62`; with `bird_netting` active, `remaining = 0.30`, so damage is `p × 0.03 × 0.30`. The factor is applied to `fieldPestQuality` (stage 4), so it is genuinely consequential. If both controls are active, `remaining` is the minimum of `1 − efficacy` (i.e. the stronger control), so it does not double-count.

## Notes

- All resolved items from the prompt checklist are confirmed: `advisoryOnly` is declared and enforced by default, `economicThresholdForSpecies` is the sole authority, and acre-scaled totals are returned.
- The JSON fallback table admits `enforcePayback` for `install_wildlife_control` even though the handler reads only `advisoryOnly`; an agent passing `enforcePayback: false` is ignored without an `ignoredArgs` echo (WLD-GOOSE-04).
