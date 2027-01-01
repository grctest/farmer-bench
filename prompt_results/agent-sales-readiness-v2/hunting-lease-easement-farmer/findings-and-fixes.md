# Findings and fixes — hunting-lease-easement farmer

Severity-ranked. Evidence class per finding: `runtime-probed` where a seed-1 probe exists in
`probes/`, `source-verified` otherwise.

## F1 — Blocker — the tenure gate dead-ends every fresh run

**Severity: critical.** `hasActiveLandTenure` (`src/farmbench/engine/land-enterprises.ts:204-220`)
requires `parcel.tenure === 'owned'` or a lease agreement with `lease.parcelId === field.parcelId`.
The seeded starting lease has `leaseId: 'home_place_40'` and no `parcelId`
(`src/farmbench/engine/scenario.ts:546-570`; `parcelId` is optional in
`src/farmbench/engine/lease-engine.ts:68-69`). So on seed 1:

- `enroll_land_enterprise` -> `PRECONDITION_FAILED` with `enablingTool: 'create_lease'`;
- `create_lease {parcelId: 'home_place_40'}` -> `ALREADY_HELD`;
- the only working unlock is `buy_land {parcelId: 'home_place_40'}` -> `OK`, `7,344,000c`
  (73% of starting cash).

**Fix.** In `hasActiveLandTenure`, accept a live agreement matched by
`lease.leaseId === parcel.parcelId` (or by `parcelId` when stamped), or stamp `parcelId` when
`createLeaseAgreement` is called for the starting lease in `scenario.ts`. Also change
`src/farmbench/tools/registry/land-enterprises.ts:66-72` so `PRECONDITION_FAILED` returns a
blocker-specific `enablingTool` instead of always `create_lease`.

## F2 — High — duty error codes become `HARNESS_ERROR`

**Severity: high (scored harness fault on a normal agent mistake).**
`UNKNOWN_DUTY`, `ALREADY_RESOLVED`, `DUTY_OVERDUE` are returned by
`honourLandEnterpriseDuty` (`src/farmbench/engine/land-enterprises.ts:508-575`) but are absent
from `HANDLER_RESULT_CODES` in `src/farmbench/tools/tool-codes.ts`. Probe (seed 1):

```
honour_land_enterprise_duty {duty_code: "Not A Duty"} -> HARNESS_ERROR
  {"tool":"honour_land_enterprise_duty",
   "message":"tool honour_land_enterprise_duty returned unregistered result code UNKNOWN_DUTY",
   "harness":true}
honour_land_enterprise_duty (twice)                   -> HARNESS_ERROR
```

**Fix.** Add the three codes to the handler code list in `tool-codes.ts`, or map them to
`VALIDATION_ERROR` / `PRECONDITION_FAILED` / `ALREADY_RESOLVED` in the engine return values.
A regression test already exists in spirit in `tests/land-enterprise-gates.test.ts`; add a
dispatcher-level test asserting `honour_land_enterprise_duty` never returns `HARNESS_ERROR`.

## F3 — High — partial enrolment is free cash; acres are not removed from cropping

**Severity: high (economic exploit).** `enrollLandEnterprise` only sets `field.enterpriseUse`
when the whole field is committed (`src/farmbench/engine/land-enterprises.ts:307-321`), the
planting gate only reads `enterpriseUse`
(`src/farmbench/tools/registry-work-order-planting.ts:685`), and the acre-aware gate
`ACRES_EXCEED_CROPPABLE` (`src/farmbench/engine/zone-fanout.ts:33`) is never armed because
`planPlantFanout`/`planHarvestFanout` are called without `croppingAcresField`
(`registry-work-order-planting.ts:2007`, `registry-work-order-harvest.ts:585`).
`zonesWithinCroppingAcres` and `croppingFractionForField` have no production caller.

Probe (seed 1): `enroll 39/40 ac -> OK, 253,500c, enterpriseUse null`; then
`plant_field {acres: 40}` passes the enterprise gate and only stops at seed inventory.

**Fix.**
- `land-enterprises.ts:307-321`: set a cropping restriction for any `enrolledAcres > 0`.
- `registry-work-order-planting.ts:685`: refuse when
  `croppingAcresForLandEnterprise(field) <= 0` or `acres > croppable`.
- `agronomy.ts:1289`: scale per-field crop development by `croppingFractionForField(field)`.
- Update `tests/land-enterprise-gates.test.ts` ("partial enrollment does not scale per-field
  crop development").

## F4 — Medium — `paymentDueDay` is published but never settled

**Severity: medium (misleading contract).** `LAND_ENTERPRISES` publishes `paymentDueDay`
30/60 and `publishedLandEnterpriseBands` publishes `paymentAuthority: 'enrollment'`
(`land-enterprises.ts:59-112`). No engine reads `enrollment.paymentDueDay`; the whole annual
payment lands at enrolment, pro-rated by remaining days.

**Fix.** Either drop `paymentDueDay` from the published bands and state "paid in full at
enrollment", or split the payment into an enrollment installment and a due-day installment in
`advanceLandEnterpriseNight`.

## F5 — Medium — misleading `enablingTool` on same-year re-enrol

**Severity: medium.** After a termination, re-enrolling the same field in the same year
returns `PRECONDITION_FAILED` with `enablingTool: 'create_lease'`
(`src/farmbench/tools/registry/land-enterprises.ts:66-72`). The real cause is the cycle guard
(`land-enterprises.ts:247-261`) and the remedy is "next crop year".

**Fix.** Return distinct codes per refusal reason (e.g. `LAND_ALREADY_ENROLLED_YEAR`,
`LAND_TENURE_REQUIRED`) and attach the matching `enablingTool` (or none).

## F6 — Low — duty codes are display labels

**Severity: low (fragile API).** Duty identifiers are the human strings
`'Easement Stewardship'` / `'Hunting Lease Safety'` (`land-enterprises.ts:96-112`), echoed as
both `code` and `notice`.

**Fix.** Add a stable `dutyId` (`stewardship`, `safety`) on `LandEnterpriseDuty` and accept it
as an alias in `honourLandEnterpriseDuty`.

## F7 — Low — land-enterprise tool schemas are permissive and lack `required`

**Severity: low.** `landEnterpriseToolEntries`
(`src/farmbench/tools/registry/land-enterprises.ts:14`) declares no hand-written
`inputSchema` for the four tools; the generated schema has no `required` list and exposes
~45 unrelated fallback keys (`field_id`/`kind`/`acres` are present, but so are `herd_id`,
`policy_id`, `work_order_id`, …). Agents get no contract-level signal about mandatory fields.

**Fix.** Add explicit hand-written schemas (like `buy_land` in
`src/farmbench/tools/registry/leases.ts:939`) for `enroll_land_enterprise`,
`terminate_land_enterprise`, `honour_land_enterprise_duty`, `get_land_enterprise_status`.

## F8 — Medium — probe-blocking: a 30-day sleep costs ~4 minutes

**Severity: medium (operational).** `end_phase {wake_in_days: 30}` took 245,595 ms on seed 1
in this container; a 365-day season cannot be probed within a normal budget. Recorded here
as the reason the full-year loop is `probe-gap` rather than `runtime-probed`.

**Fix / action.** Profile the Night 365-day tick chain; if the cost is in the full system
list, allow a systems-subset run for long-horizon probes.

## F9 — Low — band calibration vs. the lease family

**Severity: low (design).** Easement 6,500c/ac vs. starting cash rent 2,700c/ac and hunting
2,500c/ac. With no input cost and (currently, F3) no cropping loss, it is a strong one-click
revenue line.

**Fix / action.** Confirm the band is intended against the lease farm's economics, or make
the easement's acre removal actually bind (F3) so the trade is visible.

## Verified-good (no fix needed)

- `croppingAcresForLandEnterprise`, `croppingAcresZoneIds` arithmetic.
- Keyed payment postings and replay guard (`land-payment:<id>`), cycle rows.
- 20% early-exit clawback on both bands, `accounts_payable` fallback when cash is short.
- Night breach sweep, high-severity alert, `LAND_ENTERPRISE_BREACH` notice.
- Year-end expiry sweep freeing `enterpriseUse` / `enrolledAcres`.
- `landEnterpriseNavBucket` is a memo line excluded from NAV total (no double count).
- Forged per-acre rates rejected at the boundary (`VALIDATION_ERROR`).

## Implementation status (2026-12-31)

Re-checked against the current tree. Several findings were already addressed by the
in-tree `CF-*` / `T12-03` work before this pass; the rest were implemented and verified
here. Evidence: `tests/land-enterprise-gates.test.ts` (13 pass) plus the fresh seed-1
probes `probes/probe-hunting-lease-easement.fixed.seed1.ts`,
`probes/probe-hunting-lease-partial.ts`, `probes/probe-hunting-lease-breach.ts` and
`probes/probe-hunting-lease-sleep.seed1.ts`.

| ID | Severity | Status | Files and symbols | Evidence |
|---|---|---|---|---|
| F1 | critical | Implemented and verified | `engine/land-enterprises.ts#hasActiveLandTenure` already matches a live agreement by `lease.leaseId === field.parcelId`; `engine/land-enterprises.ts#landEnterpriseStatusView` now also publishes per-field `tenureEligibility` (+ `enablingTool`) so the gate is discoverable before enrolling; `registry/land-enterprises.ts#enablingToolForEnrollFailure` maps the remaining tenure refusal to `create_lease` | seed-1 `enroll_land_enterprise {F-001, conservation_easement, 40}` -> `OK`, `260000c`, no `buy_land`; `tests/land-enterprise-gates.test.ts` "a fresh seed-1 field enrolls without a land buyout" |
| F2 | high | Implemented and verified | `tools/tool-codes.ts` `TOOL_RESULT_CODE_LITERALS` now registers `UNKNOWN_DUTY` and `DUTY_OVERDUE` (`ALREADY_RESOLVED` was already registered) | dispatcher probe: wrong code -> `UNKNOWN_DUTY`; double honour -> `ALREADY_RESOLVED`; late honour -> `DUTY_OVERDUE`; test "duty refusals are registered result codes, never HARNESS_ERROR" |
| F3 | high | Implemented and verified | `engine/agronomy.ts#createAgronomySystem` scales `cropGdd` by `croppingFractionForField(field)` so partial easement acres stop developing; planting/harvest acre gates (`rejectOversizedCroppingOrder` on both standard and zoned paths) were already wired; `tests/land-enterprise-gates.test.ts` test updated to assert the croppable-share scaling | `probes/probe-hunting-lease-partial.ts` seed 1: `plant_field {acres: 40}` on a 39/40 easement -> `ACRES_EXCEED_CROPPABLE {croppingAcres: 1}`; test "partial enrollment scales per-field crop development by croppable share" |
| F4 | medium | Implemented and verified (in-tree) | `engine/land-enterprises.ts#publishedLandEnterpriseBands` publishes `paymentDueDayAdvisory: true` + `paymentAuthority: 'enrollment'`; each enrollment row carries `paymentDueDayAdvisory` | `probes/probe-hunting-lease-easement.fixed.seed1.ts` orientation record shows both flags; test "published bands carry a payment due day and the booking authority" |
| F5 | medium | Implemented and verified | `engine/land-enterprises.ts#enrollLandEnterprise` returns `DUPLICATE_ENROLLMENT` for the same-year cycle guard; `registry/land-enterprises.ts#enablingToolForEnrollFailure` maps it to `get_land_enterprise_status`, never `create_lease` | probe: re-enrol after terminate -> `DUPLICATE_ENROLLMENT {enablingTool: get_land_enterprise_status}`; test "a same-year re-enrol after termination names the cycle guard" |
| F6 | low | Implemented and verified | `engine/land-enterprises.ts#LAND_ENTERPRISES` carries `dutyId` (`stewardship` / `safety`), `publishedLandEnterpriseBands` and `LandEnterpriseDuty` publish it, and `honourLandEnterpriseDuty` accepts the stable id alongside the display label | probe: `duty_code: "stewardship"` -> `OK`; duty payload carries `dutyId`; test "duty refusals..." honours via the alias |
| F7 | low | Implemented and verified | `registry/land-enterprises.ts#landEnterpriseToolEntries`: explicit hand-written `inputSchema` with `required` (allOf/anyOf, strict-ajv compatible) for all four tools | test "land-enterprise tool schemas declare their required arguments" |
| F8 | medium | Blocked (environment) — measured | No code change. Measured cost: `probes/probe-hunting-lease-sleep.seed1.ts 1 1` -> `end_phase {wake_in_days: 1}` = 13,362 ms (13.4 s per simulated day). A 365-day season is ~80 minutes; the 30-day figure in the original audit (245,595 ms, 8.2 s/day) is the same order. Long-horizon dispatcher probing remains out of budget on this container | command + output in `probes/probe-hunting-lease-sleep.seed1.output.jsonl` |
| F9 | low | Implemented through F3 (design resolved) | No band change. With F3 the easement acre removal binds: planting the committed acres is refused and partially committed fields lose development in proportion to the croppable share, so the `6,500c/ac` band is now a real land-use trade, not a free subsidy | `probes/probe-hunting-lease-partial.fixed.seed1.output.jsonl`; F3 tests |

Adjacent pre-existing defect fixed because it made the loop unverifiable: `SHOCK_CATEGORIES` in
`src/farmbench/engine/state/invariants-advanced-systems.ts` omitted `'seed'`, so the seed-1
`SS-0-shock-seed-shortage` catalog shock made the *next* tool call after a round-budget phase
advance fail with `INVARIANT_VIOLATION` ("[advanced systems] supply-shock record
SS-0-shock-seed-shortage is invalid"). `'seed'` was added to the set.

Two smaller stage-4 observations were also closed: `terminateLandEnterprise` and
`honourLandEnterpriseDuty` on an already-expired term now return the registered `EXPIRED`
code instead of `PRECONDITION_FAILED`. The effective duty due day for a late enrollment was
already published on the enrollment row (`duties[].dueDay`) and the band's `dutyDueDay` is the
baseline term; the missed-duty clawback remains the published 20% share (a design choice, not
a defect).

Stale reference artifact: `docs/reference/tools/operations-6.json` still carries the
auto-generated (no-`required`, ~45 fallback key) schemas for the four land-enterprise tools.
It is a `bun run api:manifest` generated artifact and was deliberately not regenerated here;
re-running the manifest generator will pick the hand-written schemas up. Until then that
file's land-enterprise entries are stale relative to `src/`, which affects only the docs
reference surface, not runtime behaviour.
