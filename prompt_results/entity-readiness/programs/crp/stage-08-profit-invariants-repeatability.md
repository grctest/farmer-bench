# Stage 8 — Profit, invariants and repeatability (CRP)

**Bottom line: NOT VERIFIABLE (source-only audit).**

| Gate | Verdict | Evidence |
|---|---|---|
| Exposed / Reachable / Executed | See stages 1–5 (source-verified). |
| Effective | PARTIAL (CR-01) — quote and settlement use different rates. |
| Settled | PASS by source: `crp_paid:<year>` guard (`transfers-night.ts:294-295,420-426`), balanced `cash`/`gov_payments` posts (`:386-407`), breach fine/clawback (`:321-362`). |
| Durable | Source shows the marker lives in `programsState.funds` and survives `applyEffects`/Night close; no probe across a year boundary was run. |
| Scoring | `computeNav`/`computeDetailedNav` (`engine/scoring.ts#computeNav:744` region) prices structures/inventory and cash; no dedicated CRP asset bucket is required because payment lands in cash. |
| Repeatable | Source shows year-keyed markers allow a second season; no second-season dispatcher run was authorized. |
| Economical | **Not verifiable** — no fixed-seed 365-day probe; committed reference (`docs/reference/scripted-year-baseline.json`) is a scripted-driver artifact, not CRP-specific and not proof of current behavior. |

**Source-derived arithmetic (not runtime).** Calibrated midpoint 26,750¢/acre × 35 acres = 936,250¢, under the 5,000,000¢ annual cap; the enrollment quote is 525,000¢. A breached parcel yields 0 rental, a 25,000¢ fine, and removal of the `crp:` key. Neither arithmetic result proves that a dispatcher path reaches payment day with the parcel still enrolled.

**Evidence labels.** All line references are **source-verified**; `lat.md/information-programs.md:69-75` and `lat.md/finance-night.md:33-39` are **committed-artifact** design context; no **runtime-probed** evidence exists for this entity in this re-run.

Runtime **not re-probed**; technical support and economics reported separately.

## Renewal (current source)

Renewed 2026-11-30 against current `src/farmbench`; the historical stage analysis above is retained. For **profit invariants repeatability**, the current source is partially functional: `engine/programs.ts#crpEnrollmentEffects`, `tools/registry/leases.ts:1809`, `engine/finance/transfers-night.ts#crpRentalNight`, `tools/registry/programs.ts#get_programs`. The open item on this stage is CR-01 (Enrollment quote uses a provisional rate, not the calibrated Night rate) CR-02 (No FSA-style acreage/deadline gates on CRP enrollment) CR-03 (Unknown catalog parcel passes the eligibility feature gate) CR-04 (CRP read-out is conditional and omits the once-guard). No runtime provider or full test suite was run.
