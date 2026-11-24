# Findings and fixes — dead-stock and disposal farmer (v4)

All v3 findings were re-verified against current source. **Three fixes landed (DS-03, DS-07, DS-11), two are partial (DS-01 opt-in knob, DS-06 method fee), and seven remain still-open (DS-02, DS-04, DS-05, DS-08, DS-09, DS-10, DS-12).** F-01…F-03 remain FIXED. No finding is NEW or REGRESSED. All statuses are source-verified, runtime not re-probed.

## Findings at a glance

| ID | Severity | Status | Evidence |
|---|---|---|---|
| DS-01 | Critical | still-open (partial) | `src/farmbench/engine/livestock-husbandry.ts:1157-1162` |
| DS-02 | High | still-open | `src/farmbench/engine/livestock-tick.ts:1186-1187` |
| DS-03 | High | FIXED | `src/farmbench/engine/observe-views.ts:569-600`; `observe.ts:637-638` |
| DS-04 | High | still-open | `src/farmbench/engine/waste-system.ts:97,233,381,474,485,539` |
| DS-05 | Medium | still-open | `src/farmbench/engine/waste-system.ts:25,181-196` |
| DS-06 | Medium | FIXED (residual) | `src/farmbench/engine/predation.ts:378-403`; `animal-care.ts:350-352` |
| DS-07 | Medium | FIXED | `src/farmbench/engine/livestock-husbandry.ts:1106-1111` |
| DS-08 | Medium | still-open | `src/farmbench/engine/livestock-husbandry.ts:995`; `animal-care.ts:425` |
| DS-09 | Medium | still-open | `src/farmbench/tools/registry/animal-care.ts:396`; `predation.ts#predationRisk` |
| DS-10 | Medium | still-open | `src/farmbench/engine/waste-system.ts:28,136`; `operations.ts` |
| DS-11 | Low | FIXED | `src/farmbench/tools/registry/animal-care.ts:344,405,413,495` |
| DS-12 | High | still-open (external) | `docs/reference/scripted-year-baseline.json` |

## DS-01 — Critical — still-open (partial) — Compounding off by default; opt-in knob added

**Evidence.** `src/farmbench/engine/livestock-husbandry.ts#advanceDisposalCompounding:1152-1162` now enables compounding for `realism_v1` **or** `state.extendedSystems?.enableDisposalCompounding === true` (`:1157-1159`); default standard returns unchanged (`:1160-1162`). The Night caller exists (`finance/lifecycle-night.ts:37`, registered at `finance-system.ts:130`). So a config knob now exists (partial fix) but the default public seed-1 run still sees zero compounding and zero pathogen risk.

**Fix.** Make the comparability decision: promote the compounding Night opener into the standard set with a golden update, or require `enableDisposalCompounding:true` in this scenario's task contract. Until then publish a `get_run_config` warning that the disposal tree is inactive.

## DS-02 — High — still-open — Care-less standard mortality writes no death movement

**Evidence.** `src/farmbench/engine/livestock-tick.ts:1183-1196` gates the `death` movement on `herd.care !== undefined || realismLedger` (`:1187`). `herd.movements` is the sole input to `disposalClock` (`livestock-husbandry.ts:1002`) and the new observation slice (`observe-views.ts:569-576`).

**Fix.** Remove the `herd.care !== undefined` precondition at `livestock-tick.ts:1187`, or have `registerPredation` create a minimal care ledger. Death bookkeeping should not depend on prior care actions.

## DS-03 — High — FIXED — Disposal clock now surfaced in observation

**Current evidence.** `src/farmbench/engine/observe-views.ts:569-600` builds a per-herd `disposal` slice with `deathDay`, severity-derived `deadlineHours` (`:581-589`), `daysSinceDeath`, `disposed`, and `enablingTool`, committed at `:599-600`; `src/farmbench/engine/observe.ts:637-638` declares `Observation.disposal`. **Fix:** none needed. (Caveat: the slice is empty when DS-02 suppresses the death movement.)

## DS-04 — High — still-open — Waste inspection is dead code

**Evidence.** `src/farmbench/engine/waste-system.ts#wasteInspectionOutcome:539`, `#sampleWasteDutiesForInspection:474`, `#wasteStandingHit:233`, `#wasteDutyTotalCents:241`, `#wasteDutyCostCents:97`, `#pollutionLiabilityCents:485`, `WASTE_DUTY_REGULATIONS:381` have no live callers; no inspection tool exists in the registry.

**Fix.** Add a `wasteInspectionNight` opener beside `advanceWasteNightTick`, a read-only `get_waste_inspection` tool, and publish the outcome in `buildObservation`.

## DS-05 — Medium — still-open — Notice-to-comply fine helpers unreachable

**Evidence.** `src/farmbench/engine/waste-system.ts#NOTICE_TO_COMPLY_DAYS:25`, `#noticeToComplyDeadline:181`, `#noticeToComplyPassed:187`, `#noticeFineCents:196` are only re-exported via `src/farmbench/public/engine-operations.ts:245`; no notice entity accrues the fine in `advanceWasteNightTick`.

**Fix.** Record an issued day on `extendedSystems.waste` for overdue duties and call `noticeFineCents` once per notice with a balanced `fines`/`cash` posting.

## DS-06 — Medium — FIXED (residual) — Method choice now settles a fee

**Current evidence.** `src/farmbench/engine/predation.ts#chooseDisposalMethod:378-403` checks funds (`:389-391`), posts `pay(..., profile.costCents, 'Dead-stock disposal: <method>', 'veterinary')` (`:392-398`), persists `disposalMethod` (`:401`), and returns a real cost (`:402`). `src/farmbench/tools/registry/animal-care.ts:350` accepts a `disposalMethod` argument and returns a `disposal` object (`:344,405,413`). **Residual:** `manage_predation` uses `render|compost|bury` while `husbandry_task` allows only `renderer|compost` (`animal-care.ts:351-352`), so `render`/`bury` are not aliased.

**Fix (residual).** Alias `render→renderer`, accept `bury` in the settling tool, and persist the settled method on herd state.

## DS-07 — Medium — FIXED — Deadline now severity-scaled

**Current evidence.** `src/farmbench/engine/livestock-husbandry.ts:1106-1111` derives `severity = deadStockConditionSeverity({healthPct, diseaseSeverity})` and uses `deadStockDeadlineHours(severity)/24`; the observation slice uses the same helper (`observe-views.ts:581-589`). `waste-system.ts#deadStockDeadlineHours:167-187` returns 24–72 h. **Fix:** none needed.

## DS-08 — Medium — still-open — Delay unpunished unless dispose is called

**Evidence.** `LATE_DISPOSAL_FINE_CENTS = 15_000` (`livestock-husbandry.ts:995`) is charged only in `src/farmbench/tools/registry/animal-care.ts:425`; no per-night overdue duty exists and the fine is flat.

**Fix.** Accrue an unconditional per-night overdue dead-stock duty/fine sized by days late, keeping the action-time fine as an additional compliance charge.

## DS-09 — Medium — still-open — Compost gate and perverse risk trade

**Evidence.** `src/farmbench/tools/registry/animal-care.ts:396` still returns `COMPOST_COLD` without a fresh bedding pile; `src/farmbench/engine/predation.ts#predationRisk` still multiplies kill probability by 1.1 for compost; burial is rejected by the settling tool (`:351-352`).

**Fix.** Make compost neutral/protective in `predationRisk`, align the bedding gate with `manage_predation action=hygiene`, and accept all three methods.

## DS-10 — Medium — still-open — Spill deadline/rider liability unused

**Evidence.** `src/farmbench/engine/waste-system.ts#SPILL_RESPONSE_HOURS:28`, `#spillResponseMet:136` are unused by `advanceWasteNightTick`; `record_spill` hardcodes `reportingThresholdStatus:'unconfigured'` (`src/farmbench/tools/registry/operations.ts`); `pollutionLiabilityCents` is only called from the unreachable inspection helper.

**Fix.** Call `spillReportable` in `record_spill`, `spillResponseMet` in `advanceWasteNightTick`, and `pollutionLiabilityCents` on the posted penalty.

## DS-11 — Low — FIXED — Method cost disclosed

**Current evidence.** `src/farmbench/tools/registry/animal-care.ts` now builds a `disposal` object with `methodCents` (`:344,405,413`) and includes it in result data (`:495`), so the agent sees the method charge separately from `costCents`. **Fix:** none needed.

## DS-12 — High — still-open (external) — No profitability floor

**Evidence.** `docs/reference/scripted-year-baseline.json` seed 1 `profitCents:-478835`, `profitable:false`; fixed-cost/yield calibration open per `lat.md/agent-readiness.md#Final remediation pass`.

**Fix.** External calibration then re-baseline; do not invent constants.

## v3 findings now closed by applied fixes

- **DS-03 FIXED** — disposal deadline/clock published as `Observation.disposal`.
- **DS-07 FIXED** — deadline genuinely derived from carcass severity.
- **DS-11 FIXED** — method cost disclosed via `disposal.methodCents`.
- **DS-01 partial** — opt-in `enableDisposalCompounding` flag added (still off by default).
- **DS-06 partial** — method choice now posts a real fee and is accepted by the settling tool (`render`/`bury` alias still missing).
- **F-01/F-02/F-03 remain FIXED** — typed fallback args, unique disposal notice ids, and predation death movements still verified.

The V3 findings remediation pass also covered birth years, lot quantization, plan amendments, auction fees, `bin_entry`, duplicate notice ids, winterisation, spray residues, and VRI/ET/frost/protected-crop/FSA-tax-lender/crew/value-added wiring — none touch waste inspection, notice-to-comply fines, spill deadlines, compost risk, or delay penalties.

## Verification limits

No fixed-seed disposal probe was re-run in v4 (v3 probes ran against an EIO workarounds copy). All statuses are **source-verified, runtime not re-probed**; baseline claims are verified from `docs/reference/`. No live model provider was used.
