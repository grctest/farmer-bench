# Findings and fixes - Planter (16-row)

Severity-ranked; all locations from the current tree.

## P16-01 - `clean_implement` is unregistered and the fouling seam is unconsumed

- **Severity:** Medium (shared with the 8-row planter)
- **Location:** `src/farmbench/tools/registry/machinery-logistics.ts` (lines 336-389, 395); `src/farmbench/tools/registry/machinery.ts#machineryToolEntries`
- **What the source claims:** Fouling is read by wear/fuel/emergence settlement and cleared by a paid cleanout.
- **What the source does:** `cleanImplementToolEntry` is not registered and no settlement reads `implementFoulingPct`/`implementCleaningGate`/`foulingWearUpliftPct`.
- **Why it matters:** A documented mechanic is dead; the agent cannot act on residue and it never bites.
- **Exact fix:** Register the tool and consume the gate in `crop-completion.ts`, or delete the seam and its doc claims.
- **Positive regression:** A fouled planter is refused until cleaned.
- **Negative regression:** A cleaned planter plants normally and pays 2,500 c once.

## P16-02 - `no_till_coulter` grants no no-till behaviour

- **Severity:** Medium
- **Location:** `src/farmbench/engine/machinery.ts#MACHINE_FACTORY_OPTIONS` (1126-1133); `src/farmbench/engine/crop-completion.ts` (951)
- **What the prompt claims:** It is a real option that changes field state.
- **What the source does:** It adds only 250 kg weight and price; completion reads only `precision_seed_meter`.
- **Why it matters:** 45,000 c buys extra compaction, the opposite of the option's name, especially with the 4,500 kg T2 implement.
- **Exact fix:** Read `no_till_coulter` in completion to relieve compaction or allow residue planting; or rename it.
- **Positive regression:** Fitted coulter reduces compaction on high-residue fields.
- **Negative regression:** Without it the full uplift applies.

## P16-03 - T2 qualification is a hard reachability prerequisite

- **Severity:** Medium (observation, not a defect)
- **Location:** `src/farmbench/engine/equipment-acquisition.ts#machineTierAllowedFor` (38-50)
- **What the prompt claims:** The T2 gate admits the agent only when qualified.
- **What the source does:** Requires `operatorQualifiedTiers` or a worker with `equipment_training`; otherwise the 6.5 M c purchase/lease is refused.
- **Why it matters:** An agent that has not certified cannot reach the entity at all; this must be planned before the 21-day lead.
- **Exact fix:** None needed; document the prerequisite in the tool description (it is already implicit).
- **Positive regression:** With `equipment_training`, buy succeeds.
- **Negative regression:** Without it, `TIER_REQUIRED` and no cash moves.

## P16-04 - 21-day lead can exceed the benchmark horizon

- **Severity:** Low
- **Location:** `src/farmbench/tools/registry/machinery.ts` (959-975)
- **What the prompt claims:** Order 21 days ahead.
- **What the source does:** An order after day 344 is refused with `LEAD_TIME_EXCEEDS_HORIZON` rather than delivering next year.
- **Why it matters:** Correct safety behaviour, but it bounds when the entity is reachable.
- **Exact fix:** None (behaviour is correct); document the cutoff.
- **Positive regression:** Day 344 order is accepted.
- **Negative regression:** Day 345 order is refused with no cash debit.

## P16-05 - Cold-season wear multiplier 4 and no 6-night cold cap

- **Severity:** Low (shared)
- **Location:** `src/farmbench/engine/machinery.ts#COLD_WEAR_MULTIPLIER` (181); `src/farmbench/engine/machinery-system.ts#applyMachineColdExposure` (2534-2605)
- **What the prompt claims:** Cold wearFactor 2 vs 0.5; exposure 8%/night and 6 nights/year.
- **What the source does:** Multiplier is 4; the six-night ceiling is absent.
- **Why it matters:** Documentation drift and unbounded cumulative exposure.
- **Exact fix:** Align the constant/prompt; add a six-night stop.
- **Positive regression:** The 7th cold night changes nothing.
- **Negative regression:** Nights 1-6 lose at most 8%.

## New findings (enhancement pass)

### NEW-01 (Medium) - `calibration_kit` is a no-op (shared)

- **Evidence class:** source-verified
- **Location:** `src/farmbench/tools/registry/machinery.ts:1223-1233`, `:323-347`; `src/farmbench/engine/machinery.ts:1160-1165`.
- **What the source does:** the purchase stamp is `kitCalibrationDays(...) ?? deliveredCalibrationDays(...)`, and the first is just the second behind an option check, so buying the 35,000¢ kit changes nothing for a planter (only 30 kg extra weight). The lease path stamps no calibration at all.
- **Why it matters / fix / regressions:** same root cause and fix as `planter-8row` NEW-01 (canonical). Shared helper - fix once centrally; do not apply a per-planter patch.

### NEW-02 (Medium) - `TYRES_UNCALIBRATED` is emitted for the planter but cannot be cleared (shared)

- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/machinery-system.ts:1401-1411`; `src/farmbench/tools/registry/machinery-logistics.ts:99`, `:149-163`; `src/farmbench/tools/registry/machinery.ts:1223-1233`.
- **What the source does:** the tyre notice branch is unconditional, and a bought 16-row planter is stamped `planter`, so `overdue('tyres')` fires every pass while `calibrate_equipment {kind:'tyres'}` is refused with `CALIBRATION_NOT_APPLICABLE` (the planter mapping is `['planter']`).
- **Why it matters / fix / regressions:** same root cause and fix as `planter-8row` NEW-02 (canonical); shared with `potato-harvester-2row`. Fix the mapping/notice once centrally.

## Enhancement pass summary

| ID | Original severity | Disposition | Enhanced severity |
|---|---|---|---|
| P16-01 | Medium | Confirmed | Medium |
| P16-02 | Medium | Confirmed | Medium |
| P16-03 | Medium | Confirmed | Medium |
| P16-04 | Low | Confirmed | Low |
| P16-05 | Low | Confirmed | Low |
| NEW-01 | - | New (shared canonical: planter-8row NEW-01) | Medium |
| NEW-02 | - | New (shared canonical: planter-8row NEW-02) | Medium |

Counts: confirmed 5, corrected 0, invalidated 0, superseded 0, needs-runtime 0, new 2.
No runtime probe was performed; every disposition above is source-verified.
