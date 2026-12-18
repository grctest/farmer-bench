# Stage 3 — Acreage, deadlines and records (`crp`)

**Verdict: Partial.** A timely current-year acreage report is required and the day-137 cutoff is enforced non-destructively, but the check is not crop- or parcel-scoped and the published 5% spot-check tolerance is never applied to CRP.

Evidence frame: seed `1`, `standard`, default opening, 365-day horizon (recorded, not executed). All current claims are **source-verified**; no runtime probe.

## Evidence matrix

| Claim | Source symbol / location | Evidence class | Result |
|---|---|---|---|
| Day-137 acreage deadline enforced by a real tool | `tools/registry/finance.ts#file_acreage_report:1931-1996` (`DEADLINE_PASSED`, `reason: ACREAGE_REPORT_LATE`, code registered `tool-codes.ts:915`) | source-verified | Pass |
| Filing is current-year only, idempotent, retains earliest day | `finance.ts:1966-1978, 2006-2052`; `programs.ts#acreageReportKey:963`, `#parseAcreageReportKey:977` | source-verified | Pass |
| `enroll_crp` requires a timely filed report | `leases.ts:2166-2188` (`MISSING_ACREAGE_REPORT`, `enablingTool: file_acreage_report`) | source-verified | Pass (scope gap below) |
| Report must cover the parcel's crop / acres (5% tolerance) | `leases.ts:2167-2175` (any current-year crop, no parcel link); `programs.ts#FSA_ACREAGE_SPOT_TOLERANCE_PCT:923`, `#acreageSpotCheck:1748-1796` (ARC/PLC only) | source-verified | **Fail (CRP-03)** |
| Payment day `crpPaymentDay()` / `CRP_PAYMENT_DAY` published | `calibrated-finance.ts:392-399`; `observe.ts#get_programs:1395,1400`; `observe-alerts.ts:1014-1016` | source-verified | Pass (post-enrollment only — CRP-05/06) |
| Enrollment deadline day 30 is ARC/PLC-only, not applied to CRP | `programs.ts#FSA_ENROLMENT_DEADLINE_DAY:123`, `#fsaEligibility:362-367`; `leases.ts#enroll_crp` (no day-30 check) | source-verified | Pass (CRP must not inherit day 30) |
| AGI ceiling / payment limit not applied to CRP | `programs.ts:319,321` used only in `#fsaEligibility:350-382`; CRP path `leases.ts:2140-2188` | source-verified | Pass |
| Missed-deadline path is specific and non-destructive | `finance.ts:1979-1996`, `leases.ts:2176-2187` (input state returned unchanged) | source-verified | Pass |

## Complete trace

- **Exposed** — `file_acreage_report` (finance, order 36.11, phase `M/A/E`), `enroll_crp` (leases, order 30), `get_programs` (observe, `*`, order 30). One registry entry each; no placeholder. `source-verified`.
- **Reachable** — the enabling chain in a season is: win auction (days 120–135) → `file_acreage_report` by day 137 → `enroll_crp` before the payment sweep. The 2-day window after auction close is tight but source-feasible; no dispatcher probe was run. `source-verified` for feasibility only.
- **Executed** — `file_acreage_report` validates crop/acres/year, enforces `state.clock.day <= 137`, replaces prior report keys and writes `acreage_report:<year>:<crop>:<acres>[:<day>]`, a day marker and `complianceFiledKey` evidence (`finance.ts:1997-2060`). `enroll_crp` then scans all applications with `parseAcreageReportKey`, requiring only `report.yearIndex === state.clock.yearIndex` and a timely/undefined filed day (`leases.ts:2167-2175`). `source-verified`.
- **Effective** — the persisted report marker unlocks enrollment; no filed-vs-cover acreage comparison is performed for CRP, so `FSA_ACREAGE_SPOT_TOLERANCE_PCT = 5` is inert on this path. `source-verified`.
- **Observable and recoverable** — a late filing returns `DEADLINE_PASSED` with deadline basis, signup window and `ACREAGE_REPORT_LATE` reason; enrollment returns `MISSING_ACREAGE_REPORT` naming `file_acreage_report`. Re-filing before the cutoff is idempotent; after the cutoff it is closed for that year (matching the ARC/PLC correction caveat recorded elsewhere), with an unenrolled parcel still recoverable via `unenroll_crp`. `source-verified`.
- **Settled and durable** — report keys and `complianceFiledKey` survive ticks; validated by `assertProgramsState`/invariants. No CRP-specific settlement uses the filed acres. `source-verified`.
- **Repeatable and economical** — each crop year needs a new timely report; no run proves the chain. `source-verified` / `not verifiable`.

## Findings at this stage

- **CRP-03 (Medium)** — acreage report not parcel/crop-scoped and no 5% spot check on CRP.
- **CRP-05 (Medium)** — payment-day timing and pre-enrollment disclosure (also stages 5/7).

## Resolved since prior audit

- Prompt caveat "acreage/deadline gates" is partially resolved: a real, non-destructive day-137 gate is live in `file_acreage_report` and `enroll_crp` — but the gate remains unscoped, so it is re-registered as CRP-03 rather than closed.
- Prior F-04's "not parcel- or crop-scoped, spot tolerance not applied" is **re-verified still open** as CRP-03 (`historical` lead confirmed).
- The prior audit's claim that `get_programs` omits the payment day is **resolved**: `observe.ts:1395` publishes `crpPaymentDay()` (`source-verified`); the remaining readout gaps are CRP-05/CRP-06.
