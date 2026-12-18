# Stage 2 — Scoring (`bodyConditionScore`, `bcsTrend`, `conditionScoreFromHealth`, `herdSufficiency`)

**Stage verdict: Fully functional** (one low-severity consistency nit, BC-06). Body condition is derived from live persisted weight/health on every tick, bounded 1–5, and history is bounded and persisted; the trend is fitted from real scores and updated at Night.

## Evidence matrix

| Gate | Result | Evidence (source-verified) |
|---|---|---|
| Exposed | Pass | `get_herd_status.conditionScore` + `.bcsTrend` (`foundation.ts:451-453, 491`); `get_welfare_report.bcsTrend` for tracked herds (`animal-care.ts:899-901`); `herdDecisionProjection.nutrition.conditionScore` (`observe-alerts.ts:4225`). |
| Reachable | Pass | Reads are phase `*`; no enabling seam beyond owning a herd, which the persona satisfies before tracking. |
| Executed | Pass | `engine/livestock-depth.ts#bodyConditionScore` and `#bcsTrend`; `engine/livestock-reserves.ts#conditionScoreFromHealth`; `engine/livestock-tick-helpers.ts#herdSufficiency` — all called on the live tick path (`livestock-tick.ts:1508-1524`). |
| Effective | Pass | Condition drives `settleMortality` (`dailyMortality` condition term), `deriveClinicalSick`, `cullValueCents` condition factor, `livestockNavValueCents`, and `conditionDrift` health/recovery. |
| Observable / recoverable | Pass | `bcsTrend` publishes `direction`, `slopePerEntry`, `entries`, `note`; `reserveAlerts` emits a falling-condition alert (`conditionTrendIsFalling`, slope < -0.05) naming `get_herd_status`. |
| Settled / durable | Pass | `conditionScore` persists on `HerdState`; `tickConditionOffset` and `conditionScoreHistory` persist; invariants bound history length to 14 and each score to 1–5 (`invariants-livestock.ts:158-167`). |
| Repeatable / economical | Pass | Pure helpers; no RNG; no cash. Weight-based and health-derived paths coexist by species without forking NAV. |

## Complete trace

- **Public tool / action and exact schema (source-verified).** `get_herd_status(herd_id, detail, cursor, limit)` closed schema; `get_welfare_report(herdId?)` generated schema; `manage_livestock action=reserves|inspect` reads the same herd (its schema gap is BC-04).
- **Registration / availability predicate.** `foundationToolEntries`, `animalCareToolEntries`, `livestockToolEntries` — each once, all spread into `TOOL_REGISTRY` (`registry.ts:156/199/200/212`).
- **Handler.** `herdStatus` (`foundation.ts:304`), `get_welfare_report` invoke (`animal-care.ts:884-918`), `manageLivestockDepth` (`registry-livestock-depth.ts:189`).
- **Engine mutation / derivation (source-verified).**
  - `bodyConditionScore(kgLive, kgTarget)` (`livestock-depth.ts:18-25`): ratios 0.9/0.8/0.7/0.6 → scores 5/4/3/2, else 1.
  - `conditionScoreFromHealth(healthPct)` (`livestock-reserves.ts:124-129`): `1 + health/100*4`, clamped 1–5.
  - `bcsTrend(scores)` (`livestock-depth.ts:44-77`): least-squares slope with ±0.05 dead band; `steady` with zero slope under two entries.
  - `nextBcsHistory` (`livestock-depth.ts:149-162`): night-only, seeded-buffer-only, 14-entry cap.
  - `herdSufficiency` (`livestock-tick-helpers.ts:259-384`): for species present in `growthRatioBySpecies`, `bodyConditionScore(avgWeightKg, capWeightKg)`; otherwise `conditionScoreFromHealth(nextHealthPct)`. Adds a smoothed, health/danger-derived `conditionOffset` (clamped to [-2,0]). Returns `conditionScore`, `feedSufficiency`, `waterSufficiency`.
  - `conditionDrift` (`livestock-reserves.ts:136-188`): +0.02/day baseline, minus feed/water/thermal/disease/deficiency penalties; persists via `updateLivestock` (`livestock.ts:303-314`).
- **Scheduler / Night caller.** `createLivestockSystem` (`livestock.ts:394`) supplies `advanceHerdForTick` (`livestock-tick.ts:727`); `createStandardSystems` (`systems.ts:152-219`) installs it when `options.animals` is present, which the dispatcher always supplies (`dispatcher.ts:442, 466`). Night BCS append at `livestock-tick.ts:1718-1725`.
- **Persisted state / invariants.** `HerdState.conditionScore`, `conditionScoreHistory`, `tickConditionOffset`. `assertLivestock` → `assertHerdDepth` (`invariants-livestock.ts:240, 563`) and the history check at 158-167.
- **Observation / alert.** `herdStatus` condition/bcsTrend, `herdDecisionProjection.nutrition`, `reserveAlerts` falling-condition alert, `care.ts#recordHerdDiagnostic` (documented in `lat.md/livestock-systems.md` as the bounded per-herd diagnostic history).
- **Ledger / NAV settlement.** No posting from scoring helpers. `cullValueCents` (`livestock-breeding.ts:87-107`) applies `0.6 + (condition-1)/4*0.4`; terminal herd NAV rescales by surviving head/health/condition through `engine/zone-observability.ts#livestockNavValueCents` (documented, `lat.md/scoring.md`). `cull_livestock` passes persisted `herd.conditionScore ?? conditionScoreFromHealth(...)` (`animal-care.ts:1360-1365`) — BC-03 resolved.
- **Exact source symbols (source-verified).** `livestock-depth.ts#bodyConditionScore|#bcsTrend|#nextBcsHistory|#feedHazard`; `livestock-reserves.ts#conditionScoreFromHealth|#conditionDrift|#conditionTrendIsFalling`; `livestock-tick-helpers.ts#herdSufficiency`; `livestock-tick.ts#advanceHerdForTick`; `livestock.ts#updateLivestock|#createLivestockSystem`; `livestock-breeding.ts#cullValueCents`; `livestock-sale-gate.ts#procedureAdjustedSaleCents`.

## Which species use which condition authority

| Path | Applies to | Source |
|---|---|---|
| `bodyConditionScore(avgWeightKg, capWeightKg)` | Species present in `growthRatioBySpecies` (calibrated growth curves: beef/dairy/feedlot/sheep/swine etc.) | `livestock-tick-helpers.ts:310-316` |
| `conditionScoreFromHealth(nextHealthPct)` | Species with no growth-ratio entry (e.g. layer/broiler/working dog) | `livestock-tick-helpers.ts:310-313` |
| Health/danger offset applied to both | All herds with damage or low health | `livestock-tick-helpers.ts:317-329` |

## Notes / limitations

- History is bounded (14) and persisted; the Night append uses the sufficiency-derived score, while the persisted `conditionScore` is the post-drift value from `updateLivestock` (BC-06).
- A fresh opening herd has no persisted `conditionScore`, so `track_condition mode=start` seeds `[]` (BC-05); the first real score arrives at the first Night.
- This stage is source-verified, not runtime-probed.
