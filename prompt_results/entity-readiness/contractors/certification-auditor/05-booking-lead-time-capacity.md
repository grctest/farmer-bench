# 5. Booking, lead time and capacity

**Stage verdict: PASS (source-verified) with a discovery caveat — there is no bookable inspector capacity, no invented slot limit, and repeat enrolment is idempotent.**

The only manual inspection entry point is `compile_audit_packet`, which runs the same seeded draw (no fee, no capacity). There is no per-agent slot limit and no way to buy a favourable inspection. Enrolment is idempotent per non-expired program.

## Trace

| Element | Finding | Source symbol | Evidence |
|---|---|---|---|
| No booking / capacity | No `hire_inspector`/`book_inspection` tool or capacity table; `get_certifications` reports `auditSchedule: {basis: 'seeded', bookable: false, seedBound, auditProbabilityPct}` | `registry/certification.ts#seededAuditSchedule` | source-verified |
| Slot limit | None: `certifications.applications` is an unbounded array of enrolments; no per-program cap in the tool or invariant | `apply_certification`; `invariants-extra.ts#assertCertifications` | source-verified |
| Repeat enrolment | Existing non-expired application for the same `certificationId` returns `ALREADY_ENROLLED` before any fee, so a retry is idempotent | `registry/certification.ts#apply_certification` | source-verified |
| Fractional/rounding cost | `feeCents = Math.round(fee_cents_per_acre × acres)`; rejects non-finite/≤0 acres and unsafe-integer fees | `certifications.ts#createCertificationApplication` | source-verified |
| Multi-program stacking | `certificationPremiumPct` takes the maximum premium (`Math.max`), not a sum; fees are charged per program | `certifications.ts#certificationPremiumPct` | source-verified |
| Second-enrolment charge | Different program => another fee (intended); same program => no charge; no double charge for one enrolment | `apply_certification` | source-verified |
| On-demand inspection | `compile_audit_packet` runs `applyCertificationInspection`; `enforceInspection` defaults to `true`; the result is seed-decided, not booked | `registry/labor.ts#compile_audit_packet`; `labour-management.ts#applyCertificationInspection` | source-verified → CA-13 |
| Lead time | Transition years are the only lead time; there is no scheduling lead time | `certificationStatus` | source-verified |

## Evidence matrix

| Gate | Result | Evidence class | Notes |
|---|---|---|---|
| Exposed | PASS | source-verified | `apply_certification`, `get_certifications` |
| Reachable | PASS | source-verified | No state prerequisite beyond cash and practice |
| Executed | PASS (source-read) | source-verified | Idempotency, fee arithmetic, confirm gate |
| Effective | PASS | source-verified | No capacity limit, no fast-track, seeded draw only |
| Observable | PASS | source-verified | `bookable: false`, probability and seed-bound exposed |
| Settled/durable | PASS | source-verified | Fee posts once; enrolment persists |
| Repeatable/economical | NOT VERIFIED | — | No runtime probe |
