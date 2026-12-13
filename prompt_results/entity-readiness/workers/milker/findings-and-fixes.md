# Findings and fixes - milker specialty

All findings **source-verified** (seed 42, current ruleset, canonical opening, 365-day horizon; no
runtime probe). Summary: **0 Critical · 0 High · 2 Medium · 4 Low**.

---

## MILK-01 (Medium) - Specialty persists on the seam, not `WorkerState`, and any role may hold it

- Evidence: [[src/farmbench/engine/state/foundation-seams.ts#WorkerSeamState]] `specialty`
  (376-451); [[src/farmbench/engine/workforce.ts#setWorkerSpecialty]] checks only employment, the
  specialty id and the skill floor (959-980). `WorkerRole` has no milker
  (labour-management.ts:124-130).
- Impact: the audited field is not on `WorkerState`, and a `field` or `logistics` hand at 1,500-1,700 c/hr
  can milk exactly as a `livestock` hand. The specialty is not tied to the livestock identity.
- Fix: either move/alias specialty into `WorkerState` (or document the seam as the canonical
  location), and add a `SPECIALTY_ALLOWED_ROLES` check in `setWorkerSpecialty` that admits
  `milker` only for `livestock`.
- Positive regression: assigning `milker` to a `field` hand is refused with `ROLE_INCOMPATIBLE`.
  Negative regression: a `livestock` hand at skill 0.5 succeeds and the seam records it.

## MILK-02 (Medium) - Each collect charges the whole day's parlor hours

- Evidence: registry-livestock.ts:1313 `milkingHours = parlorMilkingHours(herd.head,
  herd.milkingsPerDay ?? 2)`; [[src/farmbench/engine/machinery.ts#parlorMilkingHours]] (451-458)
  multiplies by `milkingsPerDay`; the hours are charged to the daily seam and the parlor wear
  (registry-livestock.ts:1820-1836, 1855-1868).
- Impact: with 40 cows at 2x, one session costs 5 h instead of 2.5 h; two sessions cost 10 h
  instead of 5, inflating wages/fatigue and hitting the shift cap. The same over-charge drives
  liner wear.
- Fix: price one session (`parlorMilkingHours(head, 1)`) per collect in registry-livestock.ts, or
  derive the remaining sessions from `milkingsToday` before charging.
- Positive regression: 40 cows, 2x, two collects -> 2.5 h each, 5 h total on the seam.
  Negative regression: a 12-cow herd charges 0.75 h per session.

## MILK-03 (Low) - The parlor stall/session gate does not match the cows milked

- Evidence: `requestedCows = milkedCowIds === undefined ? 1 : milkedCowIds.length` and
  `sessionCows` compared with stalls (registry-livestock.ts:1310-1360), while the call draws the
  whole herd milk bucket.
- Impact: a 40-cow herd fits a 6-stall parlor in one call, and `milkingsToday` counts calls, not
  cows.
- Fix: compare the cows actually milked (or `herd.head`) with stalls, or split the bucket per cow.
- Positive regression: milking 40 cows on a 6-stall parlor is refused or queued.
  Negative regression: 6 cows succeed.

## MILK-04 (Low) - The owner is refused by default once any worker is employed

- Evidence: registry-livestock.ts:1425-1450 - with `employedWorkers.length > 0` and no ready
  milker, collect returns `SPECIALTY_REQUIRED`/`WORKER_UNAVAILABLE`, while an explicit
  `workerId: 'W-owner'` skips the specialty branch (1408-1424).
- Fix: fall back to the owner when no ready milker exists, or state the explicit owner id in the rejection.
- Positive regression: a farm with one field hand can milk as owner without naming the id.
  Negative regression: an exhausted owner is still refused.

## MILK-05 (Low) - The `milking` work-order operation is a shell

- Evidence: `milking` is in `WORK_ORDER_OPERATIONS` (scheduler/work-orders.ts:70-100) and reachable
  from `start_work_order` (registry/scheduler.ts:361), but `createOperationWorkOrder` requires a
  field (registry-work-orders.ts:475-480) and no completion effect handles `milking`
  (no reference in crop-completion modules). `SPECIALTY_TASK_REQUIREMENTS.milking`
  (task-assignments.ts:455) is unreachable because `assign_task` refuses the kind
  (task-assignments.ts:905-925).
- Fix: remove `milking` from `WORK_ORDER_OPERATIONS`, or implement a parlor-scoped order with a
  real effect and route the collect through it.
- Positive regression: a milking order is either refused as unsupported or produces milk.
  Negative regression: an unrelated field order is unchanged.

## MILK-06 (Low) - No milker branch in the exam-pass formula

- Evidence: [[src/farmbench/engine/workforce.ts#certExamPassProbability]] (981-997) branches on
  spray and stockperson only; the milker inherits 0.5 by coincidence.
- Fix: add an explicit milker branch (or a per-specialty table).
- Positive regression: changing the stockperson floor does not move the milker's probability.
  Negative regression: the milker's probability stays 0.7 at skill 0.5.
