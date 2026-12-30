# Stage 2 — Enrolment and eligibility

Scope: `apply_certification` requires the three-year transition, refuses an
in-year certified claim, gates enrolment on state, charges the published fee,
records dated status once and posts nothing on a rejected application.

## Outcome

**Source-verified functional, with one Medium economic finding (CER-02).** The
handler enforces every advertised gate, the fee is posted exactly once and every
rejection returns the input state unchanged. `organic` can be enrolled with
`confirm: true` but its status is `applying` throughout a 365-day run, so no
in-year certified claim is possible.

## Evidence matrix

| Trace element | Evidence |
|---|---|
| Public tool / action | `apply_certification` — `src/farmbench/tools/registry/certification.ts:73`, order 75, phase `M/A/E`, domain `certification` |
| Exported schema | Hand-written closed schema: `certification`, `certificationId`, `certification_id`, `program`, `acres` (>0), `confirm` (boolean), `answers` (audited unsupported), `notes` |
| Registration / availability | `TOOL_REGISTRY` via `certificationToolEntries`; admitted; no `available` predicate, so visible in all M/A/E states |
| Handler | `src/farmbench/tools/registry/certification.ts:96–240` — id lookup → duplicate check → acre check → `createCertificationApplication` → unreachable `CONFIRM_REQUIRED` → `certificationPracticeReady` → cash check → ledger → append application |
| Engine mutation | `postLedgerEntry` (debit `marketing`, credit `cash`); `accountBalanceCents(ledger,'cash')`; `extendedSystems.certifications.applications` append with `startedAt`, `certifiedAt`, `acres`, `feeCents`, `recordCount: 0`, `records: []` |
| Scheduler / Night caller | not applicable (synchronous mutation) |
| Persisted state / invariants | `CertificationApplicationState` (`src/farmbench/engine/state/compliance-state.ts:33`); `assertCertifications` validates unique ids, status enum, positive finite acres, safe-integer fee/recordCount, valid `startedAt`, bounded records |
| Observation / alert | `get_certifications` returns the application status, `daysRemaining`, `premiumPct`, `unreachableThisRun`, `recordCount`, `recordsComplete`, `enablingTool`; observation `sales.credentials.certifications` mirrors status and transition dates |
| Ledger / NAV settlement | Fee debits `marketing` and credits `cash` once; an `applying` application contributes 0 to the `certificationNavCents` bucket, so the fee is a pure holding-NAV reduction in-year |
| Evidence class | `source-verified` |

## Gate-by-gate trace

1. **Unknown id** — `definitionsFrom(context).find(id)` fails →
   `UNKNOWN_CERTIFICATION` with `{ certificationId }`, state unchanged.
2. **Prior enrolment** — an existing application for the same `certificationId`
   whose derived `certificationStatus !== 'expired'` returns
   `ALREADY_ENROLLED` with the existing `applicationId`. Rejected applications
   cannot leave a record behind, so retrying after a correction is safe.
3. **Acres** — `acres` defaults to total field acres; the handler requires a
   finite positive number `<= totalAcres + 1e-9`, else `VALIDATION_ERROR` with
   `{ acres, totalAcres }`. This is a farm-wide bound; it is not restricted to
   acres of eligible crops (CER-02).
4. **Dated status** — `createCertificationApplication` is pure; for `organic`
   (`transition_years: 3`) it sets `status: 'applying'`, `startedAt: clock` and
   `certifiedAt = clock + 1095 days` (earliest yearIndex 3, day 1). There is no
   code path that makes `certificationStatus` return `certified` for `organic`
   inside year 0.
5. **Transition gate** — `certificationUnreachableThisRun(organic, clock)` is
   always true in-year. Without `confirm === true` the handler returns
   `CONFIRM_REQUIRED` with `unreachableThisRun: true`, `daysRemaining`,
   `feeCents` and `reason: "transition cannot complete inside this 365-day run;
   no premium will be paid"`; state is unchanged. This is the explicit
   "requires the transition years" gate.
6. **State-derived practice gate** — `certificationPracticeReady(definition, state)`
   (`src/farmbench/engine/certifications.ts:465`). For category `organic` it
   requires `hasCommodity` over the catalog `crop_ids`: base acreage in
   `programs.baseAcres`, a current `cropStand` on a covered crop, or covered
   `fieldHistory`. Caller answers (`answers`) are never read (and the audited
   policy rejects `answers` as unsupported). Refusal is
   `FIELD_PRACTICE_INELIGIBLE` with a reason.
7. **Cash gate** — `state.finance.cashCents < application.feeCents` returns
   `INSUFFICIENT_FUNDS` with `enablingTool: 'borrow_operating_line'` and
   `requiredCents`.
8. **Fee posting** — fee is `Math.round(fee_cents_per_acre * acres)`; for the
   canonical 40-acre opening that is `3000 * 40 = 120,000¢`. The ledger posts
   debit `marketing` / credit `cash`; `finance.cashCents` is re-derived from the
   ledger; the application is appended once.
9. **Rejection safety** — every rejection branch returns `{ state, ... }` with
   the original `state`. The only state mutation is after all gates pass.

## Lifecycle gates

| Gate | Result | Basis |
|---|---|---|
| Exposed | **Pass** | One registration, closed schema covers handler args/aliases (`certification`, `certificationId`, `certification_id`, `program`, `acres`, `confirm`); `answers` is policy-rejected, not silently ignored |
| Reachable | **Pass** | Visible in M/A/E; canonical opening has `baseAcres` for corn/soybean/wheat, so the practice gate passes |
| Executed | **Pass** | Dispatcher validation normalizes `certification_id` → `certificationId`; handler mutates state synchronously |
| Effective | **Pass for fee/status; premium unreachable** | Application and fee are persisted and read by observation; status stays `applying` in-year by design |
| Observable / recoverable | **Partial** | Status and `daysRemaining` are visible; enrolled acres and the fee paid are not returned or observed (CER-09) |
| Settled / durable | **Pass** | Ledger posts once; application persists in invariant-checked state |
| Repeatable | **Pass (duplicate-safe)** | Second call returns `ALREADY_ENROLLED`; an expired application may be re-enrolled |

## Findings

- **CER-02 (Medium)** — enrolment acres and fee are caller-selected (bounded by
  total farm acres, not eligible-crop acres), and the paid premium is capped at
  `acres × 200` units per year. See [findings-and-fixes.md](findings-and-fixes.md).
- **CER-09 (Low)** — enrolled acres and fee paid are not surfaced by
  `get_certifications` or observation.

