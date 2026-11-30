# Stage 7 — Observation and alerts (CRP)

**Bottom line: PARTIAL (CR-04).**

| Gate | Verdict | Evidence |
|---|---|---|
| Exposed | PASS | `get_programs` (`tools/registry/observe.ts:1268-1379`) is a phase `'*'` read tool in `observeToolEntries`. |
| Reachable | PARTIAL | The CRP block is built only from `applications.filter(startsWith('crp:'))` (`:1342-1344`), so an unenrolled agent sees no CRP terms from this tool. |
| Executed | PASS | Read-only; calls `fsaEligibility` for ARC/PLC crops (`:1292-1304`) and derives CRP terms from `CALIBRATED_PROGRAMS.crp` and `crpPaymentDay()` (`:1357-1364`). |
| Effective | PARTIAL | Eligibility reasons, filed acreage and payment data are disclosed for ARC/PLC (`:1305-1340`); CRP discloses parcels, contract length, payment month/day, cap and one deadline (`:1354-1372`). |
| Observable | PARTIAL | `crp_rental` deadline names `enablingTool: 'get_programs'` (`:1366-1369`) rather than a tool that can change payment state; no `paidThisYear` from `funds['crp_paid:<year>']`; no eligible-parcel list here. |
| Settled | N/A | Read tool. |
| Repeatable | NOT PROBED | — |

**Now-fixed.** Prior finding “`get_programs` does not disclose CRP payment day” is resolved: `paymentDay: crpPaymentDay()` and the `crp_rental` deadline are present (`:1362-1369`). Residual CR-04 narrows it to conditional visibility plus the missing once-guard flag and wrong enabling tool.

**Other observation surface (source-verified).** `apply_grant` CRP redirect returns `eligibleParcels` and `eligible` (`programs.ts:283-288`); `buildObservation` publishes alerts/deadlines with enabling tools (`engine/observe.ts`, described in `lat.md/tools.md#Agent tools#Observations`). No CRP-specific notice is emitted by `enroll_crp` itself.

Runtime **not re-probed**.

## Renewal (current source)

Renewed 2026-11-30 against current `src/farmbench`; the historical stage analysis above is retained. For **observation alerts**, the current source is partially functional: `engine/programs.ts#crpEnrollmentEffects`, `tools/registry/leases.ts:1809`, `engine/finance/transfers-night.ts#crpRentalNight`, `tools/registry/programs.ts#get_programs`. The open item on this stage is CR-01 (Enrollment quote uses a provisional rate, not the calibrated Night rate) CR-02 (No FSA-style acreage/deadline gates on CRP enrollment) CR-03 (Unknown catalog parcel passes the eligibility feature gate) CR-04 (CRP read-out is conditional and omits the once-guard). No runtime provider or full test suite was run.
