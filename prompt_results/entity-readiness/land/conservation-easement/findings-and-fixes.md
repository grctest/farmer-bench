# Findings and fixes - conservation easement

Fixed setup for any future runtime evidence: seed **42**, `realism_v1`, standard diversified farm, 365 days. Runtime was **not re-probed**.

## CE-01 - Enroll/terminate/re-enroll mints 80% of the annual payment per cycle

- **Severity: Critical**
- **Evidence class: source-verified**
- **Where:** `src/farmbench/engine/land-enterprises.ts#enrollLandEnterprise:174-299`, `#terminateLandEnterprise:348-431`; tools at `src/farmbench/tools/registry/land-enterprises.ts:19-93`.
- **Why it matters:** Enrollment pays immediately (prorated), termination claws back only 20% and deletes both the enrollment and the field flags. Nothing records that the acres already collected for the year, so the same field can be enrolled again in the same phase. On day 1 each cycle nets `0.8 x 6,500c x acres`, repeatable until the dispatcher budget stops it. This is money minting, not a display error.
- **Exact fix:** Leave a durable per-field/per-year marker when an enrollment is terminated (for example a `land_enrollment_history` entry keyed `fieldId:yearIndex` on `programsState.applications`, or keep the enrollment row with `status: 'terminated'`), and refuse a new enrollment for that field/year with a specific code. Alternatively make termination's clawback the full annual payment within a cooling window.
- **Positive regression:** Enroll, terminate, then attempt to re-enroll the same field in the same year; assert a specific refusal and no second payment.
- **Negative regression:** A field enrolled and expired at year end can enroll again in the next year and receives one payment.

## CE-02 - NAV double counts the easement payment

- **Severity: High**
- **Evidence class: source-verified**
- **Where:** `src/farmbench/engine/land-enterprises.ts:229-246` (cash receipt), `:729-745` (`landEnterpriseNavCents`), `src/farmbench/engine/scoring.ts:856`, `979`, `1029` (bucket added to NAV).
- **Why it matters:** The annual amount is credited to cash at enrollment and then added again as `landEnterpriseReceivable`. NAV is overstated by the payment for every active enrollment, and the bucket has no matching liability or deferral.
- **Exact fix:** If the payment is immediate, drop the NAV bucket (or set it to zero for paid enrollments). If it is meant to be deferred, do not post cash at enrollment; accrue a receivable and settle it on `paymentDueDay`. Pick one model and make the ledger, NAV and published `paymentDueDay` agree.
- **Positive regression:** After enrollment, NAV minus the land-enterprise bucket equals NAV computed with the bucket removed, and the total reconciles to cash + assets.
- **Negative regression:** With no enrollment the bucket is exactly zero.

## CE-03 - The documented payment day is never honoured

- **Severity: Medium**
- **Evidence class: source-verified**
- **Where:** `LAND_ENTERPRISES.conservation_easement.paymentDueDay = 30` (`land-enterprises.ts:71`), copied to the enrollment (`:218`) and the bands (`:104`); no Night payment pass (`src/farmbench/engine/events.ts:1237` only sweeps expiry/duty).
- **Why it matters:** The published terms say the payment is due on a day, but the amount is paid at enrollment and prorated by remaining days. An agent planning around day 30 is misled, and the proration makes the same acres worth different amounts depending on when the tool is called.
- **Exact fix:** Either pay the full annual amount on `paymentDueDay` from the persisted enrollment (and do not pay at enrollment), or remove `paymentDueDay` from the published bands and document the prorated upfront payment.
- **Positive regression:** Enrolling in the morning of day 10 leaves the payment unscheduled until day 30, when exactly one full payment posts.
- **Negative regression:** A day-200 enrollment cannot collect the full annual amount if the upfront model is kept.

## CE-04 - Enrollment does not refuse a field with a standing crop

- **Severity: Medium**
- **Evidence class: source-verified**
- **Where:** `enrollLandEnterprise:184-203` (guards field id, acres, cap, prior enrollment, `enterpriseUse` only); the agronomy skip at `src/farmbench/engine/agronomy.ts:1303`, `2048` affects crop development, not an existing stand or its harvest.
- **Why it matters:** A farmer can enroll a field that already holds a crop, collect the prorated easement payment, and still harvest the standing crop from the same acres - the payment and the crop revenue stack.
- **Exact fix:** Refuse enrollment when the field has an active crop stand or pending crop work (`PRECONDITION_FAILED` with `enablingTool: harvest_field` or `terminate_work_order`), or enroll only the acres with no stand.
- **Positive regression:** A bare field enrolls; a field with a growing stand is refused with a named enabling tool and unchanged cash.
- **Negative regression:** After harvest completes, the same field can enroll.

## CE-05 - Economics not evidenced

- **Severity: Low**
- **Evidence class: source-verified for provenance; needs-runtime for the economic claim**
- **Where:** `LAND_ENTERPRISES` rate 6,500c/acre (`land-enterprises.ts:63-72`); no fixed-seed season.
- **Why it matters:** Easement income versus the forgone crop margin on the same acres cannot be established from source.
- **Exact fix:** Run a fixed-seed 365-day season with and without the easement on the same parcel and compare NAV and net income.
- **Positive regression:** The easement improves NAV in a low-margin season.
- **Negative regression:** A high-flower-margin seed shows the easement costing more than it pays, without a harness fault.
