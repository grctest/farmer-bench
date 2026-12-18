# Stage 8 — Profit

Whether a recorded 365-day year rewards clean equipment and punishes contamination and
violations through efficacy, yield, fines and rework; technical support versus persona
economics; repeatability.

Evidence basis: seed: none drawn (source-only audit; no dispatcher probe authorized) · rulesetId: realism_v1 · opening scenario: standard · horizon: 365 days (1,460 ticks)

Committed-artifact basis for the reference points below: seeds {1,2,3} and lens seed 3 in
`docs/reference/scripted-year-baseline.json`; that artifact's own ruleset label is `standard`
and its horizon is 365 days. It is dated evidence for the scripted driver, not this persona.

## Trace

| Element | Public tool/action and exact schema | Registration / availability predicate | Handler | Engine mutation | Scheduler/Night caller | Persisted state and invariants | Observation / alert | Ledger / NAV settlement | Exact source symbol | Evidence class |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Cleanout | `manage_sprayer action=clean`; provider schema keeps only `action`, `verb`, `machine_id`, `chemical`, `extraStorageKg`, `hailRiskMultiplier`, `moldRisk`, `storageBookedLb`, `dry_run` (committed shard) | single entry `order 93.1`, `field_work`, `M/A/E`, always available | `sprayerHygieneToolEntries` case `clean` | `cleanSprayer`: clears residue, stamps cleanout, recomputes field contamination, posts 4,000 cents | none (agent action) | `SprayerHygieneState`; `assertSprayerHygieneState` | residue alert clears | debit `crop_protection`, credit `cash` | `src/farmbench/engine/sprayer-hygiene.ts#cleanSprayer`, `#CLEANOUT_COST_CENTS` | source-verified |
| Spray booking | `spray_field` with required `field_id`/`fieldId`, `product_id`/`productId`, `rate_l_ac`/`rateLPerAc` | `order 15`, `field_work`, `M/A/E` | `createSprayWorkOrder` | changeover gate, label checks, inventory reservation, work order | booking | `WorkOrderEffectData {kind:'spray_field', ...}` | warnings, blocks | inventory not yet consumed | `src/farmbench/tools/registry-work-orders.ts#createSprayWorkOrder` | source-verified |
| Spray completion | scheduler dispatch | n/a | `applySprayWorkOrder` → `applySprayWorkOrderCore` | consumes litres, posts ledger, writes REI/plant-back/carryover/damage/seedbank, drift complaints, contamination, residue | scheduler completion | field stamps and machine residue; invariant hub | notices | balanced ledger; standing multiplier only under the opt-in flag | `src/farmbench/engine/crop-operations.ts#applySprayWorkOrder`, `#applySprayWorkOrderCore` | source-verified |
| Contamination debit | part of completion | n/a | `recordContamination` | 45% roll, 0.06–0.14 efficacy debit capped 0.2 | completion | `contaminationByField`, `contaminationByMachine` | none (status only) | efficacy only | `src/farmbench/engine/sprayer-hygiene.ts#recordContamination` | source-verified |
| Inspection fines | Night finance | composer | `inspectionLotteryNight` | 10% nightly draw escalated per repeat, fine per kind | `createFinanceSystem` Night chain | `compliance.violations[].inspected` | `INSPECTION_FINE` notice | debit `fines`, credit `cash`/payable | `src/farmbench/engine/finance/compliance-night.ts#inspectionLotteryNight` | source-verified |
| NAV / score | `get_nav_breakdown`, scoring | n/a | `computeNav`, `scoreFarmRun` | no sprayer-hygiene bucket exists | Night/scoring | none | `get_nav_breakdown` rows | hygiene contributes nothing directly | `src/farmbench/engine/scoring.ts#computeNav`, `#scoreFarmRun`, `#environmentalQualityBreakdown` | source-verified |
| Reference profitability | `docs/reference/scripted-year-baseline.json` | n/a | scripted driver artifact | n/a | n/a | n/a | attempt rows | terminal NAV / profit | `docs/reference/scripted-year-baseline.json` | committed-artifact |

## Economic reading (source arithmetic only)

- **Participation is dominated.** An agent that never registers a sprayer pays nothing and
  suffers no efficacy loss (residue is only written for registered machines,
  `changeoverReason` is a no-op when unregistered). An agent that registers gains no benefit
  until it first overrides a changeover, and then pays 4,000 cents per cleanout to undo a debit
  that is at most 0.2 efficacy on a bounded quality branch. The free override, or simply
  omitting the machine id at booking, avoids both.
- **The central compliance verb has no cash teeth.** Sprayer contamination never reaches a
  sale lot, so no revenue is lost. The documented gate (`RESIDUE_REFUSAL`) is dead code.
- **Storage is anti-economic.** It charges money, produces no inventory, and only lowers the
  efficacy of later sprays of that product after expiry.
- **Rinsate is a cost sink** with no effect on compliance standing unless the (undocumented)
  illegal branch is taken, which is strictly worse.
- **Fines exist only for label/PHI/drift violations**, not for contamination; the reference
  scripted attempts (which do harvest-and-sell loops) are unprofitable on all three seeds.
- **Rework is priced but not tied to hygiene:** a worked-through stop rule books
  `stopCostHours × SPRAY_STOP_HOURLY_COST_CENTS`, and missing records book at most 5,000
  cents per verification outcome; an unclean changeover books neither.

This does not prove the persona unprofitable: a skilled agent could still earn crop revenue
while spraying legally. It does show that the spray-hygiene-specific decisions currently have
no positive expected return over skipping them.

## Repeatability and terminal checks

- **Second cycle:** source supports a second clean → spray cycle (a clean clears residue and a
  later spray re-stamps it), but the rinsate (24), storage (24) and pollinator-notice (12)
  collections are lifetime caps with no rotation, so the advertised actions stop working
  permanently after enough cycles (SHF-14).
- **Terminal hygiene, compliance, ledger, NAV and invariants:** not observed. No fixed-seed
  365-day run was authorized, so I cannot claim a terminal state is reachable without harness
  faults, nor that the hygiene seam round-trips through snapshot/restore in a real run. What
  source establishes is that the seam is ordinary extended state validated on every commit
  (`assertSprayerHygieneState` from `assertStateInvariants`) and that no settlement or scoring
  path reads it terminally.
- **No inference from the reference farm:** the three committed scripted attempts are cited
  only as dated evidence that the reference driver is unprofitable; they are not this
  persona and do not establish its economics either way.

## Gate assessment

| Gate | Verdict | Evidence |
| --- | --- | --- |
| Technical support | Partial | Every stage has live code, but the loop from contamination to sale loss is missing and several gates are bypassable. |
| Economic viability | Not established | No authorized run; source arithmetic indicates hygiene is a net cost; committed reference seeds are unprofitable. |
| Repeatable | Partial | Second cycle works in source; lifetime caps end it permanently. |
| Durable | Not verified | Year-boundary arithmetic fails for storage and notices; no run was executed to observe persistence. |

## Findings touching this stage

- **SHF-02 (High)** hygiene participation is economically dominated.
- **SHF-05 (High)** no residue consequence at sale.
- **SHF-08/SHF-09 (High)** storage costs without benefit and mispriced expiry.
- **SHF-14 (Medium)** lifetime caps end repeatability.
- **SHF-10 (High)** hidden strict policy changes which applications are possible at all.
