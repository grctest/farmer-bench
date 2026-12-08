# Findings and fixes — agritourism-season-revenue farmer

Counts: **Critical 0 · High 0 · Medium 2 · Low 2**.

Enhancement pass counts: **Critical 0 · High 0 · Medium 3 · Low 3** (original 4 findings: 4 confirmed; 2 new).

---

## F66-1 (Medium) — The >20-head insurance gate accepts any active non-crop policy, regardless of coverage

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/programs.ts:1102-1122` (`nonCropCoverageForAgritourism`), gate at `src/farmbench/engine/diversified-enterprises.ts:456-462`.
- **Why it matters:** the policy requirement is meant to make large public events carry liability cover. The predicate only checks that *some* non-crop policy exists and is active (via `policyActive`); it does not check the sum insured, the insured asset, or that the event's exposure is within the policy. A 1-cent policy on a tractor unlocks a 60-head harvest dinner. That is a materially misleading gate and a compliance gap.
- **Fix:** require a policy whose insured asset is related to the event (or a dedicated liability policy), whose `sumInsuredCents` covers a published per-head exposure times `heads`, and whose coinsurance requirement is met; otherwise return `INSURANCE_REQUIRED` with the shortfall.
- **Positive regression:** 25 heads with an active policy whose sum insured ≥ heads × per-head exposure → `OK`.
- **Negative regression:** 25 heads with an active 1-cent policy → `INSURANCE_REQUIRED` and no ledger change.
- **Re-verified:** `nonCropCoverageForAgritourism` still returns true for `heads <= 20` and otherwise only checks `policyActive` on decoded policies (`programs.ts:1109-1121`). `NonCropPolicyRecord` does carry `sumInsuredCents` (`non-crop-insurance.ts:404-406`), and the nightly premium path already uses it (`finance/obligations-night.ts:165-181`), so the gate ignores data that exists.

---

## F66-2 (Medium) — Agritourism owner-hours are capped privately and not reconciled with the farm-wide owner-hour budget

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/diversified-enterprises.ts:266, 471-496`; `ownerHourConflict` callers `src/farmbench/engine/custom-job-market.ts:381`, `src/farmbench/tools/registry/finance.ts:2545`.
- **Why it matters:** `hostAgritourism` sums owner hours across agritourism events only and caps at 8h/day. It never consults `ownerHourConflict` against the scheduler's available owner hours, so an agent can spend 8 owner hours on events and still consume the full owner-hour budget on field/other work the same day. The prompt's premise that `ownerHourConflict` backs agritourism is stale, and the labour model double-books the owner.
- **Fix:** pass the remaining farm owner hours (from the scheduler reserve) into `hostAgritourism` and reject with `CAPACITY_EXCEEDED` when `ownerHourConflict(bookedEventHours + newHours, ownerHoursAvailable)`; keep the event-only cap as a secondary bound.
- **Positive regression:** events that fit inside the scheduler's remaining owner hours succeed.
- **Negative regression:** events exceeding remaining owner hours are refused and post nothing.
- **Re-verified:** `hostAgritourism` still sums only `todaysEvents` and compares to `MAX_AGRITOURISM_OWNER_HOURS_PER_DAY = 8` (`diversified-enterprises.ts:266, 464-496`); `ownerHourConflict` is defined in `engine/ancillary-income.ts:87` and called only from `custom-job-market.ts:381` and `tools/registry/finance.ts:2545`.

---

## F66-3 (Low) — Status does not disclose the policy requirement, farm caps or today's bookings

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/tools/registry/diversification.ts:555` (`offerings` only).
- **Why it matters:** the agent learns the >20-head rule, the 80 head/day and 8 hour/day caps only from rejection, which is avoidable trial-and-error.
- **Fix:** add `headsToday`, `ownerHoursToday`, `maxHeadsPerDay`, `maxOwnerHoursPerDay`, and `nonCropPolicyRequiredAboveHeads: 20` with `enablingTool: enroll_non_crop_policy` to `get_enterprise_status`.
- **Positive regression:** a status read before hosting shows remaining head and hour capacity.
- **Negative regression:** status remains read-only (no state mutation).
- **Re-verified:** the enterprise-status payload still publishes `offerings: AGRITOURISM_OFFERINGS` and no per-day bookings or caps (`diversification.ts:555`).

---

## F66-4 (Low) — Affordability gate compares cash to labour before crediting event revenue

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/diversified-enterprises.ts:508-510`.
- **Why it matters:** an event that nets positive can still be refused when cash < labour cost, because revenue is posted after the check. Minor agent friction.
- **Fix:** compare cash + revenueCents to labourCostCents, or post revenue first and then check.
- **Positive regression:** a low-cash farm can host a net-positive event.
- **Negative regression:** a truly unaffordable event (labour > cash + revenue) is still refused.
- **Re-verified:** the check is still `if (state.finance.cashCents < labourCostCents) return INSUFFICIENT_FUNDS` before either ledger posting (`diversified-enterprises.ts:505-510`).

---

## New findings (enhancement pass)

## NEW-01 (Medium) — Agritourism record cap is a lifetime cap: after 40 events the enterprise is permanently locked out

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/diversified-enterprises.ts:258` (`MAX_AGRITOURISM_EVENTS = 40`), `:497-499` (`RECORD_CAP_EXCEEDED`), `:564` (append-only), `src/farmbench/engine/state/invariants-extra.ts:248` (invariant bound).
- **Why it matters:** `current.events` is append-only and never pruned by year, so the 40-event cap is a lifetime cap on the whole run, not a per-day or per-year guard. With up to 80 heads/day and 8 owner-hours/day an agent can legitimately host several events a day and hit 40 within the first weeks; from then on every `offer_agritourism` call fails `RECORD_CAP_EXCEEDED` for the rest of the 365-day season. The stage-5 note that repeat-day minting is "bounded by the record cap" understates this: the bound becomes a permanent dead capability.
- **Fix:** retain only the current (or current plus previous) crop year of events, or key the cap per year (`events.filter(e => e.yearIndex === clock.yearIndex).length`), keeping the persisted array bounded. The invariant stays the same size bound.
- **Positive regression:** after 40 events in year 0, a day-1 year-1 event succeeds and posts cash; the retained array stays ≤ 40.
- **Negative regression:** the same-day head/hour caps still refuse over-capacity events, and an event count above the cap in persisted state still fails the invariant (`invariants-extra.ts:248`).

## NEW-02 (Low) — `standingFactor` clamps are unreachable: neighbour standing 0..100 yields only 0.9..1.0

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/diversified-enterprises.ts:500-504`; standing bound `src/farmbench/engine/state/invariants-community.ts:43-45`.
- **Why it matters:** `standingFactor = clamp(0.9 + standing/1000, 0.8, 1.2)`. Neighbour standing is validated to 0..100, so the factor can only range 0.9..1.0: the 0.8 floor and the 1.2 ceiling are dead, and good standing never earns a premium above the neutral 1.0. The stage-3 claim "clamped 0.8-1.2" describes a band the code cannot reach, and an agent optimising standing is rewarded only by avoiding a 10% discount.
- **Fix:** either publish the intended mapping (e.g. `0.8 + standing/250` for a real 0.8-1.2 band) or document the actual 0.9-1.0 discount-only band and drop the dead clamps.
- **Positive regression:** a unit test pins the factor at standing 0, 50 and 100 to the documented values.
- **Negative regression:** the revenue formula and standing delta are otherwise unchanged.

---

## Enhancement pass summary

| Finding | Disposition | Why |
|---|---|---|
| F66-1 | Confirmed (Medium) | Gate still ignores sum insured/asset (`programs.ts:1109-1121`) even though the policy record carries it |
| F66-2 | Confirmed (Medium) | `hostAgritourism` still never calls `ownerHourConflict` (`diversified-enterprises.ts:464-496`) |
| F66-3 | Confirmed (Low) | Status still exposes only `offerings` (`diversification.ts:555`) |
| F66-4 | Confirmed (Low) | Cash-vs-labour check still precedes revenue (`diversified-enterprises.ts:508-510`) |
| NEW-01 | New (Medium) | 40-event cap is lifetime because events are append-only (`diversified-enterprises.ts:497-499,564`) |
| NEW-02 | New (Low) | `standingsFactor` effective range is 0.9..1.0, clamps unreachable (`:500-504`; `invariants-community.ts:43-45`) |

All dispositions are source-verified; no runtime probe was run (not authorized). Fix collision note: NEW-01 changes the retained-event window, which no other report's fix touches; F66-2's owner-hour change must reuse the scheduler reserve, not a second private cap.
