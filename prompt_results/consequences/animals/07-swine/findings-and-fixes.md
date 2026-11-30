# Findings and fixes — swine

Severity: Critical = state corruption/harness crash/money mint/core-loop blocker; High = major missing consequence, exploitable bypass or material valuation failure; Medium = partial mechanic, hidden state or helper-only seam; Low = localized schema/document/helper drift.

## SW-05 — Medium — no dedicated paid pen-density recovery tool (STILL OPEN, narrowed)

**Finding.** Density is charged through `assessBunkSpace`, `herdWelfare` and `advanceHerdDisease`, and `PEN_CLEANING_INTERVAL_DAYS` governs care, but there is no paid "thin/clean pen" tool action that clears density-linked welfare debt. The bounded helper `src/farmbench/engine/livestock-husbandry.ts#applyPenRemediation` (stamps `clean`, restores bedding to 95, caller posts `PEN_REMEDIATION_FEE_CENTS = 3_500`) exists yet has no tool, Night or observation caller — a source-wide search finds it only in its defining file. Density relief today is one-time head reduction (depopulate/cull) or the predation-opt-in barn-hygiene round (`checkBarnHygiene`, also restoring bedding to 95). Evidence class: source-verified.

**Fix.** Wire `applyPenRemediation` into a paid pen-management tool action that stamps `clean`, restores bedding, posts exactly 3,500 cents once, and reduces a persisted density-stress accumulator without erasing mortality or disease history.

**Positive regression.** Over-dense pen remediated and charged once → intake discount and space points recover over the published interval.

**Negative regression.** Repeated remediation calls in one phase cannot double-heal or double-charge; prior disease and debt remain visible.

## SW-03 — Medium — no swine-specific fire or spill state mutation (STILL OPEN)

**Finding.** `src/farmbench/engine/emergency-response.ts#INCIDENT_PLAYBOOKS` holds a generic `barn_fire` playbook, but no writer ties a barn/manure/feed fire or spill to swine `HerdState.head`, `healthPct`, manure debt or facility condition on the audited chain. Nearby generic seams — mixing-pad spill records, the waste-system spill penalty path — have no writer tied to the swine pen, its manure facility or its pork lots. The prompt requires this gap recorded explicitly rather than inferred from manure accrual. Evidence class: source-verified (absence).

**Fix.** Add a seeded swine fire/spill incident handler that mutates the affected `HerdState` and manure facility, posts a bounded liability through `postLedgerEntry`, and publishes an `enablingTool` in observation.

**Positive regression.** Paid fire-response actions limit head loss and liability; facility condition and herd health post once.

**Negative regression.** Ignited confinement barn → real head loss and manure-source contamination persist; no phantom capacity or free clean-up appears.

## Resolved since prior audit

- **SW-01 (High) — RESOLVED.** A dedicated pork grade now exists and is priced at every outlet. `src/farmbench/engine/livestock-processing.ts#swineCarcassGrade` (A/B/C/`processing` from persisted weight, condition, health and quarantine — never a caller label) via `#swineCarcassGradeForHerd` is consumed by `send_to_processing` (`src/farmbench/tools/registry/markets.ts`, 74%-dressing payout times `gradeMultiplier(swineGrade)`), `process_livestock` (`src/farmbench/tools/registry/animal-care.ts`) and `src/farmbench/tools/livestock/registry-livestock-depth.ts`. Thin, sick, overdense or withdrawn swine are downgraded or refused identically everywhere; alias relabels (`pig`/`hog`) cannot restore prime grade.
- **SW-02 (High) — RESOLVED.** Pen-to-pen contagion now exists as a bounded, seeded path. `src/farmbench/engine/livestock-disease.ts#neighbourIntroductionMultiplier` (each diseased herd contributes `severity x proximity x 0.25`, proximity 1 shared / 0.5 otherwise, capped by `NEIGHBOUR_PRESSURE_CAP`) is folded with the predation hygiene multiplier into `introductionMultiplier` by `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick`, clamped with `max(1, ...)` inside `advanceHerdDisease`. One neglected infected pen raises the neighbour's annual risk with quarantine persisting; unconnected pens see no infection.
- **SW-04 (Low) — RESOLVED.** `src/farmbench/engine/livestock-ration.ts#herdRationStatus` now has a live caller: `get_herd_status` (`src/farmbench/tools/registry/foundation.ts`) computes and returns ration completeness, feed/water days and gain-per-kg, so a missing `soy-meal`/`mineral-mix` component surfaces before the sale gate.
- **SW-06 (Low) — RESOLVED.** The prompt anchor is now accurate: `src/farmbench/catalog/schemas.ts#ClosedAnimalIdSchema` is an exported symbol (line 348) rather than a private const, with `AnimalIdSchema` remaining the validation authority — documentation drift eliminated.

## Verified as current (not findings)

- Buy caps: `HERD_HOUSING_CAPS.swine = 100`, sow head bound 8, `WORKING_DOG_LIMIT_EXCEEDED` separation, `USE_APIARY_TOOL` rejection of `bees`. Source-verified.
- `advanceHerdForTick` → `settleMortality` is the only nightly head-loss writer; `survivorsAfterDays` is advisory. Source-verified.
- Disease clamps density to `[0,2]`, converts annual risk to a daily draw, stamps 14-day quarantine and decays severity. Source-verified.
- `evaluateRation`, `rationSwitchPenalty` (7 days), `assessBunkSpace` (`BUNK_CM_PER_HEAD.swine = 30`), `sizeWater`, `assessFeedHazard`, `heatFactorForHerd`, `assessColdWetNewborn`, `assessCreepZone`, `cullPriceCurve` all exist with live callers. Source-verified.
- `penManureKgPerDay`, `penManureZoneSpread`, `applyPenManureZoneSpread`, `MANURE_CAPTURE_SHARE`, `DAILY_MANURE_KG_PER_HEAD.swine` are real and coupled to zoned fields. Source-verified.
- `sweepMmpDeadlines`, `recordViolation`, `INSPECTION_FINE_CENTS` (with late-penalty cap) are live Night/finance seams. Source-verified.
- `livestockSaleGate`, `LIVESTOCK_SALE_GATE_CODES`, `livestockSaleEnablingTool`, `processorDeliveryAcceptance`, `processorCapacityGate`, `processorDailyCapacity`, `cullSettlementCents`, `auctionSale`, `DELIVERY_WELFARE_FLOOR = 50` are live and share state-derived truth. Source-verified.
- `careStatus`, `daysSinceFed`, `daysSinceWater`, `PEN_CLEANING_INTERVAL_DAYS = 7`, `penCleaningDueDays`, `herdIsNeglected` are ledger-derived and observable. Source-verified.
- `postLedgerEntry`, `computeNav`, `forcedLiquidationNav`, `scoreFarmRun` are the single settlement/NAV path. Source-verified.
- Year rollover via `advancePhase` (`yearIndex + 1`) performs no reset of `HerdState`, ledger, disease, withdrawal or grade history in the audited chain. Source-verified.
