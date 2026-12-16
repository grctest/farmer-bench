# Gate 6 - Observable and actionable

**Verdict: PASS**

- Evidence class: source-verified.
- Observation: `src/farmbench/engine/observe.ts#buildObservation`; alerts/deadlines `src/farmbench/engine/observe-alerts.ts#noticeEnablingTool`, `#namedDeadlines`.
- Withdrawal and hold countdowns are published (`src/farmbench/engine/observe-views.ts#herdWithdrawalClocks`, committed-artifact).
- Recovery actions are named in refusals via enabling tools (`src/farmbench/engine/enabling-tool-integrity.ts#isRegisteredToolReference`; `src/farmbench/tools/tool-codes.ts#DOMAIN_REJECTION_CODES`).
- Quotes are state-derived: `src/farmbench/engine/machinery.ts#repairQuoteCents`, `#repairNetNavCents`, `#machineSaleQuoteCents`.
- Residual: the honey residue tool advertises a `verified` clearance without an evidence source (F-11-01).
