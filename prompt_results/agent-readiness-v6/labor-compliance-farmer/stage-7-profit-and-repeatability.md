# Stage 7 — Profit and repeatability

**Stage verdict: Partially functional.** A first annual cycle of on-time filing, PPE purchase and payroll is fully reachable and settles through cash/NAV in source; guard paths fail safely and idempotency prevents duplicate postings. Two limits prevent a clean "fully functional" rating: (a) the never-filed penalty undercharge and filing-cost accounting defects documented as LC-1/LC-4/LC-5 mean compliance costs are not economically faithful; (b) a **second annual cycle is impossible inside the 365-day horizon** — `yearIndex` rolls to 1 only after day 365 night (`engine/clock.ts#advancePhase`), which is beyond the attempt horizon. That is a source-derived impossibility, not a runtime observation. Economic viability and persona profitability remain **not verifiable** source-only; no fixed-seed run was authorized.

**Basis:** standard ruleset, default opening scenario, 365-day horizon; seed `42` historical lead only; runtime not re-probed.

## Evidence matrix

| Claim | Source symbol / line | Evidence class | Status |
|---|---|---|---|
| A full 365-day season is 1,460 ticks and one crop year; year 1 starts only after day 365 | `README.md` (13); `engine/clock.ts#initialClock` (75–78), `#advancePhase` (99–131) | source-verified | impossibility for second cycle |
| Per-year filing uniqueness/markers keyed by `yearIndex`, so a second year would be independently filable if the horizon extended | `fileLabourFiling` (294–301, 342); `advanceLabourComplianceNight` (422–449) | source-verified | pass (structural) |
| Filings/PPE/payroll costs reach cash and NAV: `fines`, `equipment`, `labor`, `insurance` postings; wages payable is a NAV liability | `ledger.ts#postLedgerEntry`; `scoring.ts#computeNav` (1032), `#outstandingObligationsCents` (1554–1585), `#scoreFarmRun` (1291) | source-verified | pass (accounting caveats LC-2/LC-3/LC-5) |
| Repeat call of `file_labour_compliance` returns `ALREADY_FILED` and no state change | `fileLabourFiling` (294–301) | source-verified | pass |
| Repeat PPE purchase merges into a line; 12-line cap refuses a new line at cap | `buyPPE` (511–530) | source-verified | pass |
| Repeat `pay_payroll` with no payable returns `VALIDATION_ERROR`; idempotency key blocks replay with same call id | `labor-payroll.ts` (27–34); `dispatcher.ts#invokeTool` (944–966), `#invokeToolDispatch` (1039–1043) | source-verified | pass |
| Never-filed obligation settles at 1× daily (or 2× without the seam), not the published cap — worst compliance behaviour is cheapest | `labour-compliance.ts#advanceLabourComplianceNight` (433–449); `finance/payroll-night.ts` (30–67) | source-verified | **LC-1** |
| Filing-cost preview can overstate the eventual charge; PPE cost is capitalized and never consumed | `labour-compliance.ts#labourFilingAnnualLiabilityCents` (254–265), `#buyPPE` (531–539) | source-verified | **LC-4** / LC-3 family |
| Terminal state reachable in source: scoring, bankruptcy gate and forced-liquidation posting all have live callers | `scoring.ts#scoreFarmRun` (1291), `#bankruptcyReason`; `season/attempt.ts#terminalSettlementPosting` | source-verified | pass (no runtime fault probed) |
| Commitment artifacts (reference-year baseline) are dated evidence, not proof of today's source behaviour | `lat.md/validity-evidence.md` (11, 17–19); `docs/reference/scripted-year-baseline.json` | committed-artifact | noted, not used as profitability proof |

## Complete trace

**Public tool / action + exact schema.** Composite of stages 1–5: `file_labour_compliance` (96), `buy_ppe` (97), `pay_payroll` (49.9), `get_labour_compliance_status` (98), `get_upcoming_obligations` (26.5), `get_observation` (316). Source-verified.

**Registration and availability predicate.** As in earlier stages; all are in M/A/E or `*`, no prerequisites. Source-verified.

**Handler.** Agents call the tools; `invokeTool` applies call-id fingerprinting, canonical-hash idempotency, phase/round guards, validation and bankruptcy gating before the handler (`dispatcher.ts#invokeToolDispatch` 997–1071, `#invokeToolCore` 1084+). Source-verified.

**Engine mutation.** As in stages 2–5; all mutations return replacement state committed only after the dispatcher guard chain. Source-verified.

**Scheduler / Night caller.** `labor-system.ts#runNightDomainPasses` (556) and `finance-system.ts#payrollPenaltyNight` (163) run each night; `runTick` (`engine/tick.ts`) sequences systems; terminal settlement in `season/attempt.ts#terminalSettlementPosting`. Source-verified.

**Persisted state and invariants.** `assertStateInvariants` hub plus `invariants-extra.ts` (408–437); canonical snapshot hashing in `core/canonical.ts#canonicalHash` and `engine/facade.ts#stateHash`. Source-verified.

**Observation / alert.** Status/obligation/deadline readouts and Night notices (stages 1–5) make each cost legible to an agent; `get_profit_levers` publishes the `buy_ppe` lever. Source-verified.

**Ledger / NAV settlement.** Balanced double-entry postings; `cash` recomputed from ledger in filing/PPE paths; `pay_payroll` cash mirrored by hand (LC-5). NAV includes cash and wages-payable liability. Source-verified.

**Exact source symbols (index).** `engine/clock.ts#advancePhase#initialClock`; `engine/labour-compliance.ts#fileLabourFiling#buyPPE#advanceLabourComplianceNight`; `tools/registry/labor-payroll.ts#laborPayrollToolEntries`; `runner/dispatcher.ts#invokeTool#invokeToolCore`; `engine/ledger.ts#postLedgerEntry`; `engine/scoring.ts#computeNav#outstandingObligationsCents#scoreFarmRun`; `season/attempt.ts#terminalSettlementPosting`.

**Evidence class:** source-verified for support/defects/impossibility; **not verifiable** for profitability; no **runtime-probed** claim.
