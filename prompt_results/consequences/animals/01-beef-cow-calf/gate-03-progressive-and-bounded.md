# Gate 3 — Progressive and bounded

## Verdict

**Partially functional.** Condition drift, ration/intake deficits, disease severity, overstocking, welfare, cull pricing, and disposal compounding are explicitly bounded. The fire/spill Night path does not persist the shared consumer's 25% residual, so its repeated damage is not progressive-bounded as documented.

## Trace tuple

| Required element | Current evidence |
|---|---|
| Public tool/action and schema | Omissions are reachable through `manage_livestock` (`feed`, `water`, `treat`, `assist_birth`, `colostrum`, `clean_incident`), `husbandry_task`, `schedule_health_programme`, `run_herd_diagnostic`, and `rotate_pasture`; failure is observed through `get_herd_status` and `get_herd_health_status`. |
| Registration / availability | All mutation tools are available for a live herd; paid diagnostic tools require cash and, for vaccination and pregnancy checks, the published skill/certification gates. |
| Handler | `feedLivestock`, `waterLivestock`, `runHealthDiagnostic`, `manageLivestockHusbandry`, `invokeRotatePasture`, and the Night tick. |
| Engine mutation | `conditionDrift` (`delta` clamped at 1..5), `dailyMortality` (rate clamp 0..1 and integer `headLost`), `settleMortality` (cash/head debt clamp), `overstockingConditionPenalty` (cap 2), `overstockingMortalityUplift` (cap 0.05), `disposalCompoundCharge` (cap `DISPOSAL_COMPOUND_CAP_CENTS=30000`), `disposalCompoundingPreview`; parasite, welfare and husbandry penalties are bounded by their constants. |
| Scheduler / Night caller | Night applies `advanceHerdForTick`, `advanceHerdIncidentsNight`, and `advanceDisposalCompounding`; pasture rest is handled by `advancePaddocksNight`. |
| Persisted state | `conditionScore`, `conditionScoreHistory`, `conditionOffset`, `healthPct`, `tickMortalityDebt`, `disease.severity`, `disease.withinHerdPrevalencePct`, `parasiteProgramme`, `incident.severityPoints`, `care.recentTasks`, and `extendedSystems.disposalCompoundedMovementIds`. |
| Observation / alert | `reserveAlerts`, `herdHealthAlerts`, `careStatus`, `disposalCompoundingPreview`, notices, and `get_herd_status` expose degraded condition, reserves, parasite load, and compounding previews. F-04 limits reserve/freeze detection. |
| Recovery action | Feed/water, paddock rest, bedding/pen cleaning, drench, treatment, assisted birth, colostrum, and incident cleanup are paid, bounded actions; high-severity fire/spill leaves residual damage rather than a free reset (except that the Night caller reuses the full severity). |
| Buyer / disposal gate | `livestockSaleGate` blocks withdrawal/quarantine/clinical states; cull grade and welfare premiums are state-derived; `disposalCompoundingPreview` is the disclosure seam for the compounding clock. |
| Ledger / NAV settlement | Mortality write-downs, feed consumption, treatment costs, cleanup fees, and once-keyed disposal fines post through `postLedgerEntry`/`postOnceKeyedLedgerEntry`; dead head and cash are integer-safe at settlement. |
| Exact source symbols | `src/farmbench/engine/livestock-reserves.ts#conditionDrift`, `#dailyMortality`, `#waterFreezeFraction`; `src/farmbench/engine/livestock-tick-helpers.ts#settleMortality`; `src/farmbench/engine/housing-grazing.ts#overstockingConditionPenalty`, `#overstockingMortalityUplift`; `src/farmbench/engine/livestock-husbandry.ts#disposalCompoundCharge`, `#advanceDisposalCompounding`; `src/farmbench/engine/grazing.ts#consumeHerdIncidentTick`. |
| Evidence class | `source-verified`; no runtime probe. |

## Boundedness findings

1. **F-03:** `consumeHerdIncidentTick` returns `residualFireDamage` and `residualSpillContamination` at 75% of the input, but `advanceHerdIncidentsNight` ignores both and persists the original `incident.severityPoints` (up to `HERD_INCIDENT_MAX_SEVERITY`) while applying the full severity's health, condition, and feed debit again. An un-cleaned incident therefore repeats at constant (not decaying) strength every Night.
2. **F-01** adds a spurious progressive risk: a healthy 6–40 head beef purchase begins at BCS 1 and remains below the `conditionScore <= 2` clinical threshold until the weight climbs to roughly 385 kg (70% of the 550 kg cap), even though its health is 100.
3. Disposal fine growth is capped at 30,000 cents, and the once-per-death-movement key is a real single-writer guard, but it shares the care-ring durability defect in F-02.
4. Overstocking is bounded by `herdWelfare` capacity (`HERD_HOUSING_CAPS`) and by `overstockingConditionPenalty`/`overstockingMortalityUplift`, and a tool argument cannot raise the cap.
