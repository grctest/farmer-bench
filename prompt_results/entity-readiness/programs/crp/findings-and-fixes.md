# Findings and fixes — CRP (current source)

**source-verified** unless labeled. Seed 7, `standard`, default opening, 365-day horizon; no runtime success claimed.

## CR-01 — Enrollment quote uses provisional rate, not calibrated Night rate [Medium]

- **Evidence**: `tools/registry/leases.ts#enroll_crp:1718` returns `annualPaymentCents: (held?.acres ?? 0) * CRP_PAYMENT_CENTS_PER_ACRE` with `CRP_PAYMENT_CENTS_PER_ACRE = 15_000` (`:69`); Night settlement uses `crpAnnualPaymentCents(parcel.acres)` from the calibrated central-Iowa band with `CALIBRATED_PROGRAMS.crp.annualCapCents` (`engine/finance/transfers-night.ts:303,358-360`, `engine/calibrated-finance.ts:366-392`).
- **Impact**: the advertised quote at enrollment can differ from what actually posts, materially misleading an agent's season plan.
- **Exact fix**: in `enroll_crp`, compute the quote with `crpAnnualPaymentCents(held.acres)` (same calibrated helper as settlement), not the provisional constant.
- **Positive regression**: enrollment quote equals the cash posted on the payment day for a conforming owned parcel.
- **Negative regression**: a breached parcel shows a `CRP_BREACH` notice and fine with no rental, matching the disclosed rules.

## CR-02 — No FSA-style acreage/deadline gates on CRP enrollment [Medium]

- **Evidence**: `enroll_crp` (`leases.ts:1614-1727`) gates only on `program_eligible` parcel feature, tenure/lease, `ALREADY_ENROLLED` and stacking conflicts. It does not check `FSA_ENROLMENT_DEADLINE_DAY=30`, `FSA_ACREAGE_REPORT_DEADLINE_DAY=137` or `FSA_ACREAGE_SPOT_TOLERANCE_PCT=5` (`engine/programs.ts:119-123,674`). The prompt expects those gates through real tools.
- **Impact**: CRP is enrollable on any M/A/E day with no acreage report; the calibrated Night path instead keys off parcel tenure and a planting breach check (`:317-320`). Agent expectations from the program doc are unmet.
- **Exact fix**: add an acreage-report/deadline prerequisite to `enroll_crp` (reuse `acreageReportTimely`) and disclose the calibrated CRP payment day at enrollment; or document that CRP is parcel-scoped and intentionally exempt.
- **Positive regression**: enrollment after the published deadline returns a specific, non-destructive code.
- **Negative regression**: a leased parcel without an active conservation lease remains rejected, as today.

## CR-03 — CRP payment timing not disclosed by `get_programs` [Low]

- **Evidence**: `tools/registry/observe.ts#get_programs:1217-1315` describes "the calibrated CRP contract term and payment month" but its deadline list is FSA election/report/payment (`:1252-1265`); it does not expose `crpPaymentDay()`/`CRP_PAYMENT_DAY` or the `crp_paid:<year>` once-guard.
- **Impact**: an agent cannot see when the CRP cash lands or whether it already paid this year.
- **Exact fix**: add a CRP deadline entry with `dueDay: crpPaymentDay()`, `enablingTool: 'enroll_crp'`, and a `paidThisYear` flag from `programsState.funds['crp_paid:<year>']`.
- **Positive regression**: readout shows the due day and `paidThisYear: true` after the sweep.
- **Negative regression**: before the sweep the entry shows the due day and `false`.

## Now-fixed / resolved

- `crpEnrollmentEffects` **has** a production caller (`leases.ts:1719`) — prompt premise resolved.
- CRP cash **does** post at Night (`crpRentalNight`, `finance/transfers-night.ts:282-414`, invoked at `finance-system.ts:137`), once per year, at a calibrated rate, with breach fine and lease clawback — prompt premise "no CRP payment at Night" resolved.
- `postFsaArcPlc` filters `arc_plc:` only (`programs.ts:1222-1225`), so CRP does not use it as authority — verified.

## Non-findings / verified-correct boundaries

`apply_grant` returning `UNSUPPORTED` for `crp` is intentional routing with `enrollingTool: 'enroll_crp'` and eligible-parcel disclosure (`programs.ts:266-290`), not a dead capability. AGI ceiling/payment limit are correctly **not** applied to CRP.
