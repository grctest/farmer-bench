# Stage 13 — Invariants, guard paths and 365-day durability

**Entity:** `accountant` · **Evidence:** source-verified only; runtime not re-probed.
**Fixed context:** seed `contractors-accountant`, ruleset `realism_v1`, canonical opening, horizon 365 days.

## Evidence matrix

| # | Claim | Evidence class | Source |
|---|---|---|---|
| 13.1 | After the fee posts, ledger cash equals finance cash and the consultation record satisfies its hub validator | source-verified | `invariants.ts#assertStateInvariants` cash check (247–248), `#assertConsultationState` call (198); `requestConsultation` (540–547) |
| 13.2 | The full invariant hub runs on every Night tick by default (and on every tick when the run is validate-always) | source-verified | `tick.ts#runTick` (109–118); `facade.ts#endPhase` (329–335) |
| 13.3 | Two accountant replies on one Night append duplicate `tax_election:` markers (and usually duplicate `tax_filed:` markers), and `assertProgramsState` rejects duplicate application strings | source-verified | `consultation.ts#advanceConsultationNight` (662–686, 731–748); `invariants-extra.ts#assertProgramsState` (1970–2008) |
| 13.4 | The throw happens during phase advancement, outside the tool handler's try/catch, and is classified as a `harness_error` by the provider session | source-verified | `dispatcher.ts#invokeToolCore` (1536–1574 vs 1651–1691); `providers/session.ts` (1209–1260) |
| 13.5 | Consultation records survive the year boundary: caps are year-keyed, records are retained, and expiry may fall in the next year (the invariant only requires expiry year ≥ arrival year) | source-verified | `assertConsultationState` (1565–1648), expiry checks (1630–1636); `consultationsForYear` (302–309) |
| 13.6 | Un-year-stamped lender markers survive into later years and still satisfy `lenderFiledDocuments` | source-verified | `lender.ts#lenderFiledDocuments` (592–626) |
| 13.7 | Too-early advice is not rejected or degraded (no freshness gate); too-late is rejected at the year boundary; insufficient cash and duplicates are rejected without mutation | source-verified | `requestConsultation` (417–502); `resolveProjectionArtifact` (1711–1732) |
| 13.8 | The tax-election failure path can surface as `HARNESS_ERROR` instead of a domain rejection | source-verified | `tax.ts#applyTaxElection` (290–377); `dispatcher.ts` (1575–1588) |
| 13.9 | No path was found that mints cash from the consultation itself: the fee is debited, refunds reverse it, forfeitures reclassify it | source-verified | `requestConsultation` (523–547); `cancelConsultation` (1546–1577) |

## Full trace

- **Public tool/action and schema.** `manage_consultation`; `end_phase`/`advance_one_day` drive the Night that resolves replies.
- **Registration and availability predicate.** `observe` / `M/A/E`.
- **Handler.** `registry/consultation.ts`.
- **Engine mutation.** Consultation seam, applications, notices, ledger.
- **Scheduler/Night caller.** `finance-system.ts` lines 159–193 (consultation at 184, covenants at 192).
- **Persisted state and invariants.** `assertStateInvariants` full hub: `assertProgramsState` (153) runs before `assertConsultationState` (198).
- **Observation/alert.** Pending/ready/expired (union only) cards; `CONSULT_REPLY_READY` notice.
- **Ledger/NAV settlement.** Stage 10.
- **Exact source symbols.** `assertStateInvariants`, `assertProgramsState`, `assertConsultationState`, `runTick`, `advanceConsultationNight`.
- **Evidence class.** Source-verified; the 365-day terminal-state claim is not runtime-probed.

## Gate verdict

- **Durable: partial.** Single engagement: the fee and record persist correctly. Multi-request: the same-Night duplicate is a hard invariant failure (ACC-C1), and cross-year markers leak (ACC-M7).
- **365-day terminal state: not verifiable by this audit.** Source shows at least one realistic harness-fault path; whether a particular seed avoids it is a runtime question and no probe was authorized.

## Findings

- [ACC-C1](findings-and-fixes.md#acc-c1), [ACC-H4](findings-and-fixes.md#acc-h4), [ACC-H2](findings-and-fixes.md#acc-h2), [ACC-M7](findings-and-fixes.md#acc-m7), [ACC-L7](findings-and-fixes.md#acc-l7).
