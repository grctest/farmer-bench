# Findings and fixes — agritourism-season-revenue farmer

Counts: **Critical 0 · High 0 · Medium 2 · Low 2**.

---

## F66-1 (Medium) — The >20-head insurance gate accepts any active non-crop policy, regardless of coverage

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/programs.ts:1102-1122` (`nonCropCoverageForAgritourism`), gate at `src/farmbench/engine/diversified-enterprises.ts:456-462`.
- **Why it matters:** the policy requirement is meant to make large public events carry liability cover. The predicate only checks that *some* non-crop policy exists and is active (via `policyActive`); it does not check the sum insured, the insured asset, or that the event's exposure is within the policy. A 1-cent policy on a tractor unlocks a 60-head harvest dinner. That is a materially misleading gate and a compliance gap.
- **Fix:** require a policy whose insured asset is related to the event (or a dedicated liability policy), whose `sumInsuredCents` covers a published per-head exposure times `heads`, and whose coinsurance requirement is met; otherwise return `INSURANCE_REQUIRED` with the shortfall.
- **Positive regression:** 25 heads with an active policy whose sum insured ≥ heads × per-head exposure → `OK`.
- **Negative regression:** 25 heads with an active 1-cent policy → `INSURANCE_REQUIRED` and no ledger change.

---

## F66-2 (Medium) — Agritourism owner-hours are capped privately and not reconciled with the farm-wide owner-hour budget

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/diversified-enterprises.ts:266, 471-496`; `ownerHourConflict` callers `src/farmbench/engine/custom-job-market.ts:381`, `src/farmbench/tools/registry/finance.ts:2545`.
- **Why it matters:** `hostAgritourism` sums owner hours across agritourism events only and caps at 8h/day. It never consults `ownerHourConflict` against the scheduler's available owner hours, so an agent can spend 8 owner hours on events and still consume the full owner-hour budget on field/other work the same day. The prompt's premise that `ownerHourConflict` backs agritourism is stale, and the labour model double-books the owner.
- **Fix:** pass the remaining farm owner hours (from the scheduler reserve) into `hostAgritourism` and reject with `CAPACITY_EXCEEDED` when `ownerHourConflict(bookedEventHours + newHours, ownerHoursAvailable)`; keep the event-only cap as a secondary bound.
- **Positive regression:** events that fit inside the scheduler's remaining owner hours succeed.
- **Negative regression:** events exceeding remaining owner hours are refused and post nothing.

---

## F66-3 (Low) — Status does not disclose the policy requirement, farm caps or today's bookings

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/tools/registry/diversification.ts:555` (`offerings` only).
- **Why it matters:** the agent learns the >20-head rule, the 80 head/day and 8 hour/day caps only from rejection, which is avoidable trial-and-error.
- **Fix:** add `headsToday`, `ownerHoursToday`, `maxHeadsPerDay`, `maxOwnerHoursPerDay`, and `nonCropPolicyRequiredAboveHeads: 20` with `enablingTool: enroll_non_crop_policy` to `get_enterprise_status`.
- **Positive regression:** a status read before hosting shows remaining head and hour capacity.
- **Negative regression:** status remains read-only (no state mutation).

---

## F66-4 (Low) — Affordability gate compares cash to labour before crediting event revenue

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/diversified-enterprises.ts:508-510`.
- **Why it matters:** an event that nets positive can still be refused when cash < labour cost, because revenue is posted after the check. Minor agent friction.
- **Fix:** compare cash + revenueCents to labourCostCents, or post revenue first and then check.
- **Positive regression:** a low-cash farm can host a net-positive event.
- **Negative regression:** a truly unaffordable event (labour > cash + revenue) is still refused.
