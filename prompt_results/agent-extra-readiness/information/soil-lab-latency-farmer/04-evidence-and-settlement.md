# Stage 8 — Evidence and settlement

Does the delayed, noisy value reach cash and state, rather than instant ground truth?

## Yes, through real costs and one real state application

- **Cash:** sampling debits `professional_fees` and credits `cash` for
  `composites × 1,500¢`, plus worker pay when a worker is bound
  (`tools/registry/field-work.ts:1225-1250`).
- **State:** the record is appended to `field.soilTests` with `availableAt`,
  `turnaroundBusinessDays`, conditions, warnings, composites and cost
  (`field-work.ts:1300-1330`); precision-grid submissions also persist derived zones and
  prescriptions (`precisionGridPrescription`, `field-work.ts:1255-1258`, `1305-1318`).
- **Delayed application:** `settleSoilTestNitrateCredits` adds nitrate to field soil only
  after availability, capped by the gap to the measured value, once
  (`engine/soil-test.ts:527-575`), on the Night path (`engine/strip-trials.ts:326-334`).
  The invariant rejects settlements before `availableAt` (`soil-test.ts:660-670`).
- **Not instant:** the test result is not exposed and the credit is not applied on the
  sampling tick; the composite values are noisy lognormal/normal draws around the true
  pools (`measureComposite`, `applyNutrientError`), not the pools themselves.

## What is weak

- The credit is applied to soil nitrate, but the *decision* path (fertilizer rate) is
  advisory only (03-credit-dating-and-decision.md), and the display credit is not the
  applied credit (L3).
- No fixed-seed evidence artifact (no probe run) shows sampling → turnaround → credit →
  rate. The pieces are unit-invariant-checked, but the end-to-end claim is untested.
- The waterlogging condition is unreachable (L1), so one published source of "bad sampling"
  cannot occur.

## Settlement

No sale or NAV value is set from soil-test data directly; the credit changes field nutrient
state, which can affect yield and therefore later settlement through the normal engine
paths. That is a legitimate state effect, not a shortcut.

**Runtime not re-probed.**
