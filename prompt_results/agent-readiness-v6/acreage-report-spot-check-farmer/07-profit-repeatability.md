# Stage 7 — Profit and repeatability

All claims **source-verified**; runtime not re-probed. Economic viability is assessed separately and is **not verifiable** from source alone.

## Evidence matrix

| Gate | Public tool / schema | Registration & availability | Handler → engine → Night | Observation | Ledger / NAV / invariant | Evidence | Verdict |
|---|---|---|---|---|---|---|---|
| Effective (accurate vs sloppy) | Same election/report tools | — | Accurate report: spot-check pass ⇒ pay. Sloppy (outside 5%): withheld + notice (03). Late report: withheld + `ACREAGE_REPORT_LATE` notice (`programs.ts:1424-1440`). Docs open: withheld + notice (`1465-1481`) | Notices name crop/year/reason | No posting on withhold paths (verified in source) | source-verified | Pass (differential mechanism live) |
| Effective (eligibility at pay) | — | — | `postFsaArcPlc` checks election existence, base>0, filed+timely, evidence>0, spot, docs, payment>0 — it does **not** call `fsaEligibility` (grep: only definition + `apply_grant`/`get_programs` callers) ⇒ AGI ceiling & conservation checked only at election time; post-election violations still pay | Readout `enrolled` (day≤30 mapped) can be false while Night pays | — | source-verified | **Fail** (91-A04) |
| Settled | — | — | PLC: `plcPaymentCents` 85% base × APH × ref−spot, cap 12.5M¢ (`programs.ts:327-345`); ARC: `arcPaymentCents` 86%/10% (`356-376`) gated by benchmark validation (`1502-1519`); net = `fsaNetPaymentCents` (5.7%) (`1530`) | Notice states net/sequestration | Balanced cash/`gov_payments` posting; cash re-derived from ledger | source-verified | Pass (formula) |
| Repeatable | Second year: yearless election key pays again without re-election; `fsa_paid:<year>:<crop>` prevents same-year double; new year needs new timely report for that yearIndex (`1422`) | — | Election-day/readout year scoping diverges (stage 01) | — | Year-boundary keys in report/paid markers | source-verified | Partial (91-A09) |
| Durable | Across tick: applications persist in state; no tick rebuild | — | Night caller chain: `createFinanceSystem` → `settlementSweepsNight` → `postFsaArcPlc` only when `clock.day===215` (`1401`) | — | NAV includes cash (scoring `assembleNav:705-727`); receivables par (06). **No program-specific invariant** for acreage/election/paid key uniqueness (91-A12) | source-verified | Partial |
| Economical | — | — | Source arithmetic only: payment >0 iff spot<reference (PLC) etc. No fixed-seed run executed; published reference driver is a different persona and is unprofitable on seeds 1–3 (**committed-artifact**, `README.md:3`) — does not establish or refute this persona | — | — | committed-artifact + source-verified formulas | **Not verifiable** (econ) |

## Trace

Accurate vs sloppy is genuinely differentiated at day 215 by spot-check/docs/timeliness notices with no money movement on failure. The persona's edge (clean paperwork) is therefore mechanically real for corn/soybean. Profit cannot be claimed: payment size depends on market spot vs calibrated reference, APH/base defaults (`scenario.ts:792-793`: corn 20ac/180bu, soybean 16/55, winter_wheat 4/65), and sequestration; no runtime run was authorized or performed.

Findings: 91-A04, 91-A09, 91-A12. Overall stage: Partially functional (technical), economic result separate: not verifiable.
