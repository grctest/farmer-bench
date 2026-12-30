# Stage 8 — Profit

**Goal:** determine whether the recorded 365-day year rewards clean equipment and punishes contamination and violations through efficacy, yield, fines and rework; separate technical support from persona economics; repeat a second changeover/spray cycle; verify terminal hygiene, compliance, ledger, NAV and invariants.

**Evidence parameters:** seed — none exercised; ruleset — `realism_v1`; opening — canonical catalog opening; horizon — 365 days. No fixed-seed 365-day run was executed, so no profit claim is made. Evidence class: `source-verified` + `historical` (prior-audit leads re-checked).

## Cost/reward paths that exist in source

| Lever | Value / formula | Source symbol | Direction |
|---|---|---|---|
| Cleanout | `CLEANOUT_COST_CENTS = 4 000` c per clean (`crop_protection` / `cash`) | `sprayer-hygiene.ts#cleanSprayer` | cost of being clean |
| Rinsate | `RINSATE_DISPOSAL_COST_CENTS = 1 500` c legal; illegal adds a 25,000 c fine at 25 % detection | `#disposeRinsate`, `#ILLEGAL_RINSATE_FINE_CENTS` | cost / risk |
| Storage | `quantityL × (catalog L price or 1 200 c)`; efficacy decays after expiry (−0.05…−0.5) | `#inventoryPesticide`, `#storageEfficacyFactor` | cost; only penalty |
| Contamination efficacy | 45 % hit, 0.06–0.14 per hit, cap 0.2; scales `sprayCoverageEfficacy` | `#recordContamination`, `crop-operations.ts` | reduced pest control → yield |
| Bloom without notice | ×0.9 efficacy; bee colony drift exposure if not coordinated | `crop-operations.ts`, `bees.ts` | yield / colony value |
| PHI harvest | lot downgraded to `sample` + violation | `crop-completion-harvest.ts:955` | price dockage |
| Label advisory cuts | `recordViolation` per cut; Night inspection at 10 % (+15 %/repeat) with `INSPECTION_FINE_CENTS` 4,000–12,000 c per spray kind | `work-order-label-checks.ts`, `compliance-night.ts#inspectionLotteryNight` | fines |
| Standing | drift complaint docks ~12 standing → `communityStandingMultiplier`/`communityTermsMultiplier` | `community.ts` | terms |
| NAV / scoring | hygiene records carry no asset value; costs hit `crop_protection`; contamination and yield effects flow to crop valuation only | `scoring.ts#computeNav` verifies lot/ledger truth | net |

## Checks

| Check | Result | Evidence |
|---|---|---|
| Does a clean program cost money? | yes — 4,000 c per cleanout + 1,500 c per legal rinsate | `source-verified` |
| Does contamination cost money? | indirectly: contamination lowers `sprayCoverageEfficacy` / pest suppression; per-machine isolation is broken (SH-05) | `source-verified` |
| Does an unclean override get priced? | yes, 45 % chance of efficacy debit; never refused | `source-verified` |
| Is the clean path actually forced? | **no** — the changeover gate is bypassed by omitting the sprayer (SH-03); storage and notices are avoidable/unvalidated (SH-01/02) | `source-verified` |
| Second changeover/spray cycle | mechanics are idempotent/deterministic (`rinsateRecordIdFor`, `boomSpillRecordId`, per-day keys) and repeatable | `source-verified` |
| Terminal invariants | `assertSprayerHygieneState` wired into `assertStateInvariants`; misses notice cap/uniqueness (SH-12) | `source-verified` |
| 365-day terminal state without harness faults | **not probed** — no seed/run executed | not established |
| Persona profitability from the recorded year | **not established** — no fixed-seed run; generic reference profitability is not this persona | not established |

## Stage verdict

**Not verifiable.** The economic levers are wired and internally consistent on paper (cleanout 4,000 c, legal rinsate 1,500 c, illegal fine 25,000 c, inspection fines 4,000–12,000 c, PHI dockage, standing-terms movement), but no 365-day fixed-seed run was executed, and two of the control levers (changeover, pollinator notice) can be avoided/eased, so clean-equipment economics are not reliably enforced.

## Relevant source symbols

`src/farmbench/engine/sprayer-hygiene.ts#CLEANOUT_COST_CENTS` · `#RINSATE_DISPOSAL_COST_CENTS` · `#ILLEGAL_RINSATE_FINE_CENTS` · `#PESTICIDE_STORAGE_CENTS_PER_L` · `src/farmbench/engine/compliance.ts#INSPECTION_FINE_CENTS` · `src/farmbench/engine/finance/compliance-night.ts#inspectionLotteryNight` · `src/farmbench/engine/scoring.ts#computeNav` · `#scoreFarmRun` · `src/farmbench/engine/state/invariants.ts#assertStateInvariants`
