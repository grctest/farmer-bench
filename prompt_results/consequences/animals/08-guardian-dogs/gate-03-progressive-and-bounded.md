# Gate 3 — Progressive and bounded

**Verdict: Partially met** (source-verified; no runtime probe).

All key quantities are explicitly clamped and deteriorate progressively, but two defects break the bound/decay contract: `MAX_PREDATION_EVENTS` permanently stops new predation draws at 24 events (M6), and interleaving species chores in one phase bypasses the one-claim guard, letting health recovery and cash charges repeat (M2).

## Complete trace tuple

| Field | Current source |
|---|---|
| Public tool / action / schema | `perform_species_chore` (`walk_guardian_dogs`, `water_yard`, `repair_yard`), `manage_predation` (`assign_guardian`, `install`, `hygiene`, `dispose`), `manage_livestock` (`feed`, `water`, `treat`), `buy_livestock`. |
| Registration / availability predicate | `M/A/E` phase; see gate 1. |
| Handler | `performSpeciesChore`, `guardianWalkReduction`, `predationRisk`, `assignedGuardianReduction`, `advancePredationNight`, `advanceSpeciesChoresNight`, `advancePredationNight`/`uncollectedCarcassCount`, `predationIntroductionMultiplier`. |
| Engine mutation | Bounded scalar updates to `healthPct`, `feedReserveKg`, `waterReserveL`, `predation.beddingConditionPct`, `pestCount`, `guardianWalk*`, `events` (bounded). |
| Scheduler / Night caller | `advancePredationNight` (`predation.ts:895`) applies bedding decay (`max(40, x-1.5)`), pest creep (`min(8, x+1)` at 30% draw), risk draw and event append; `advanceSpeciesChoresNight` (`species-husbandry.ts:946`) applies litter decay/health penalties; `advanceHerdForTick` applies feed/water/mortality. |
| Persisted state | `healthPct` 0-100, `conditionScore` 1-5, `feedReserveKg` >= 0, `waterReserveL` >= 0, `predation.beddingConditionPct` 40-95, `predation.pestCount` 0-8, `predation.events` ≤ 24, `predation.guardianWalkYearIndex/Day`, `yardSiting` booleans, `care.recentTasks`. |
| Observation / alert | `predationRiskView` publishes `nightlyRiskPct` clamped at 0.2 (20%), `guardianWalkEfficacyPct`, `protection.avoidedRiskPct`; `predationAlerts` surfaces bedding < 60, pests ≥ 5, hygiene overdue, carcass deadline, recent kill/injury; `speciesChoreAlerts` surfaces due/missed chores. |
| Recovery action | Bounded paid actions: walk (30-day freshness, 0.55 ceiling), water (2-day freshness), yard repair (12,000 ¢), feed/water/vet, controls (efficacy decays to 0.3 floor over 730 days), barn hygiene (bedding → 95, pests re-rolled 0-5), disposal (paired one carcass per task). |
| Buyer / disposal gate | `livestockSaleGate` (working animal refusal), `process_livestock` species check, `manage_predation action=dispose` paired clear. |
| Ledger / NAV settlement | Each bounded action posts once per its guard; NAV reflects health/condition only via `livestockNavValueCents`. |
| Exact source symbol | `guardianWalkReduction` (`species-husbandry.ts:605-648`), `assignedGuardianReduction` (`predation.ts:272`), `predationRisk` (`:376`), `controlEfficacy` (`:357`), `advancePredationNight` (`:895`), `MAX_PREDATION_EVENTS` (`:118`), `performSpeciesChore` (`:281`). |
| Evidence class | source-verified |

## Bounds and decay (source)

| Quantity | Formula / clamp | Source |
|---|---|---|
| Guardian walk ceiling | `0.55` (- implicitly, fixed 0.55 ceiling) | `guardianWalkReduction` |
| Walk freshness | linear `max(0, 1 - ageDays/30)`; 0 after 30 days | `GUARDIAN_WALK_FRESH_DAYS = 30` |
| Health factor | `max(0, min(1, (healthPct - 40)/30))`; 0 below 40%, full at 70%+ | `GUARDIAN_MIN_HEALTH_PCT = 40` |
| Head factor | `max(0, min(1, head))`; 0 at head 0 | `guardianWalkReduction` |
| Yard siting | fail closed if `secured` or `sheltered` false, or `water` false, or water-care age > 2 days, or `waterReserveL <= 0` | `guardianWalkReduction` (`:629-643`) |
| Combined guardian reduction | multiplicative `1-(1-r1)(1-r2)` over up to `MAX_GUARDIAN_HERDS=4` | `assignedGuardianReduction` |
| Nightly risk cap | `min(0.2, risk*(1-reduction)*carcass*attractant*hygiene)` | `predationRisk` |
| Control decay | `efficacy * condition * max(0.3, 1 - age/730)` | `controlEfficacy` |
| Carcass attractance | `1 + min(0.5, uncollected*0.1)` | `predationRisk` |
| Disease introduction | `(1 + (90-bedding)/300 + pests*0.01 + uncollected*0.02) * disposalFactor`, rounded/1000 | `predationIntroductionMultiplier` |
| Bedding / pest | bedding drifts `max(40, x-1.5)`/night; pests `min(8, x+1)` at 30% | `advancePredationNight` |
| Event retention | `MAX_PREDATION_EVENTS = 24`; when reached, **all future draws are skipped** (`continue`) | `predation.ts:118, ~925` |
| Health clamp | `max(0, min(100, health + delta))`; injury `-5`; walk `+1` | `species-husbandry.ts`, `predation.ts` |
| Chore re-claim guard | Only compares `detail.lastChoreId` to the new chore id (single slot) | `species-husbandry.ts:303-308` |

## Findings against this gate

- **M6 (High/Medium)** — at 24 events the Night pass `continue`s and never re-rolls predation; the "bound" becomes permanent immunity on long (730-day) runs.
- **M2 (Medium)** — the "one claim per chore per phase" guard is a single `lastChoreId` slot; alternating `walk_guardian_dogs` and `water_yard` in the same phase lets each run repeatedly, adding `healthDelta` and posting labour/cash each time.
- **M1 (Medium)** — repeated `dispose` in the same phase pays again while `recordCareTask` refuses the second record.
- No unbounded integer or instant-reset path was found for health, head, walk aging or risk.
