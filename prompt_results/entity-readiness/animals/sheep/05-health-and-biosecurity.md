# Stage 05 — Health and biosecurity (best and worst)

**Verdict: functional, with one Low identity gap.** Treatment, withdrawal (including the 28-day copper course), disease progression, welfare and the paid vet call are all live and enforced at every outlet. The scrapie tag is herd-level rather than per animal.

Context: seed `farmbench`, ruleset `realism_v1`, detail `individual`, opening `standard`, horizon 365 days. No runtime probe.

## Evidence matrix

| Claim | Class | Source |
|---|---|---|
| `recordTreatment` caps animal ids at 100 and writes a deterministic treatment id | source-verified | `src/farmbench/engine/livestock-health.ts:143-173` |
| `withdrawalTicksRemaining = max(0, start + withdrawal - currentTick)` | source-verified | `livestock-health.ts:175-197` |
| Group and per-animal withdrawals both block; all-blocked is `WITHDRAWAL_ACTIVE`, mixed is `COHORT_MIXED_WITHDRAWAL` | source-verified | `livestock-cohorts.ts#saleGateForHerd` (`1730-1986`) |
| Clinical sickness is a persisted flag that refuses sale and delivery | source-verified | `livestock-health.ts:37-97`; `livestock-sale-gate.ts:502-514` |
| Disease hazard is a converted annual risk with density, housing, vaccination and programme multipliers; a hit quarantines for 14 days | source-verified | `src/farmbench/engine/livestock-disease.ts#advanceHerdDisease`; `lat.md/livestock-systems.md` §Disease and health |
| Vaccination needs 30 days between doses and 0.25 coverage per effective dose | source-verified | `livestock-disease.ts:80-100` |
| Welfare index is one derived 0..100 score with a 50-point minimum standard | source-verified | `src/farmbench/engine/livestock-welfare.ts:93-224` |
| `callVetLivestock` charges an 8,000¢ reputation-adjusted fee, needs a vet script, clears disease and adds 10 health | source-verified | `src/farmbench/engine/livestock/call-vet.ts:35-108` |
| FAMACHA/scrapie aliases delegate to FEC and tag procedures, sheep-only | source-verified | `src/farmbench/tools/livestock/registry-livestock.ts:324-380` |
| Drench/FEC/footbath/fly control are priced actions with persisted programme state | source-verified | `src/farmbench/tools/livestock/registry-livestock-parasites.ts` |
| Copper toxicity writes treatment and per-animal withdrawal stamps | source-verified | `livestock-nutrition.ts:781-903` |
| Aliases positive/negative | committed-artifact | `tests/unit/entity-readiness/animals-sheep.test.ts:377-407` |
| Copper settlement suite | committed-artifact | `tests/unit/engine/chunk-t6-copper.test.ts`; `tests/ration-copper-safety.test.ts` |

## End-to-end trace

- **Exposed.** `manage_livestock` actions `treat`, `drench`, `fec_test`, `footbath`, `fly_control`, `housing_check`, `programme_status`, `minerals`, `famacha_score`, `scrapie_tag`; `husbandry_task` (vaccinate, deworm, foot_trim, vet, dispose); `call_vet` inside the livestock husbandry table.
- **Reachable.** Each action validates the herd, the inventory or the cash and returns an enabling tool when it cannot pay.
- **Executed.** Tool handler → `recordTreatment` / `parasiteProgramme` / `callVetLivestock` → `postLedgerEntry` → herd patch → invariant hub.
- **Effective.** Active withdrawals block lamb, wool and cull sales; a quarantine blocks movement; a disease cuts health and raises mortality; a vet visit clears the pathogen.
- **Observable and recoverable.** `get_herd_status` publishes withdrawal countdown and cause, disease, welfare band, care-due reasons; the sale refusals name the enabling tool.
- **Settled and durable.** Treatment records and individual withdrawal stamps persist; a mixed flock cannot be sold as a whole to dodge a subset withdrawal.
- **Repeatable and economical.** Fees are bounded and posted once per action.

## Findings

### SHEEP-13 (Low) — scrapie identification is a herd-level tag

The `scrapie_tag` alias persists `animalTag` on the herd (`registry-livestock.ts:371-380`; test at `animals-sheep.test.ts:384-393`). Scrapie ID is an individual-animal requirement; with individual detail the tag cannot distinguish 80 ewes. Fix: persist the tag on the animal rows via `animalIds` and keep the herd field as a summary.
Positive scenario: tagging 3 named animals records 3 ids that survive a partial sale. Negative: a tag on a non-sheep herd is refused (already true).

### Best practice / worst practice

- **Best:** FEC before drenching (the FEC action records EPG and advises at ≥ 200), product rotation, a 21-day footbath rotation in wet months, fly control before the season, scrapie tagging, a vet script plus paid vet visit for disease, full withdrawal compliance, and paddock rest to cut parasite pressure.
- **Worst:** blind repeated drenches (0.45 efficacy, resistance selected), no ID, copper overdose (20% deaths, 112-tick block), ignored clinical sickness (the flag refuses every outlet until recovery), deadstock left undisposed (`DEADSTOCK_NOT_SALEABLE` and the compounding disposal charge).
