# Stage 5 — Night posting and once-only settlement (CRP)

**Bottom line: PASS (now-fixed).**

| Gate | Verdict | Evidence |
|---|---|---|
| Exposed | PASS | `crpRentalNight` is a named finance Night wrapper (`finance/transfers-night.ts:282`) composed in `finance-system.ts:137`. |
| Reachable | PASS | Runs every Night tick; no-ops unless `clock.day === crpPaymentDay()` (October, `calibrated-finance.ts:341,371-372`) or legacy day 200 (`transfers-night.ts:296-298`). |
| Executed | PASS | Iterates `crp:` application keys (`:299-301`), skips leased parcels without an active conservation lease (`:310-316`), checks planted-cover breach (`:317-320`), posts via `applyEffects` (`:386-407`). |
| Effective | PASS | Pays `crpAnnualPaymentCents(parcel.acres)` capped by `CALIBRATED_PROGRAMS.crp.annualCapCents` (`:303,380-385`); breach path fines 25,000¢, applies lease clawback via `applyLeaseClawback` (`:321-362`) and unenrolls (`:409-419`). |
| Observable | PASS | Emits `CRP_BREACH` notices (`:363-377`); payment read-out in `get_programs` (residual CR-04). |
| Settled | PASS | `crp_paid:<year>` marker set at `:420-426` and checked at `:294-295`, so a second Night pass or replay cannot pay again. Ledger `cash`/`gov_payments` is balanced by `applyEffects`. |
| Repeatable | NOT PROBED | Source shows a per-year guard; a second season uses a new `<year>` key. |

**Now-fixed.** The prompt premise “no CRP payment at Night” does not reproduce. `grantReceiptsNight` (`transfers-night.ts:204-267`) is the grant-receivable authority and is **not** used for CRP; `postFsaArcPlc` does not pay CRP.

Runtime **not re-probed**; no claim that a fixed-seed run reached day 200/274 with positive cash.

## Renewal (current source)

Renewed 2026-11-30 against current `src/farmbench`; the historical stage analysis above is retained. For **night posting**, the current source is partially functional: `engine/programs.ts#crpEnrollmentEffects`, `tools/registry/leases.ts:1809`, `engine/finance/transfers-night.ts#crpRentalNight`, `tools/registry/programs.ts#get_programs`. The open item on this stage is CR-01 (Enrollment quote uses a provisional rate, not the calibrated Night rate) CR-02 (No FSA-style acreage/deadline gates on CRP enrollment) CR-03 (Unknown catalog parcel passes the eligibility feature gate) CR-04 (CRP read-out is conditional and omits the once-guard). No runtime provider or full test suite was run.
