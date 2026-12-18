# Stage 3 — Acreage, deadlines and records (`arc_plc`)

**Verdict: Partially functional.** Enrolment day 30, acreage-report day 137 and payment day 215 are published constants with live tool enforcement; `file_acreage_report` is idempotent and retains the earliest filing day; the missed-deadline path is specific and non-destructive. The day-215 payment exists on one exact Night (no "first Night at or after" fallback), and FSA deadlines are hidden until enrolment (FA-06). Evidence: **source-verified**; no runtime probe.

## Persona frame

Seed `1`, `standard` ruleset, default opening scenario, 365-day horizon (recorded, not executed).

## Claim / evidence matrix

| Claim | Source symbol | Evidence class | Gate |
|---|---|---|---|
| Day-30 enrolment deadline is live | `programs.ts#FSA_ENROLMENT_DEADLINE_DAY:123`; `apply_grant:1189-1209` | source-verified | pass |
| Day-137 acreage deadline is live in a real tool | `programs.ts#FSA_ACREAGE_REPORT_DEADLINE_DAY:125`; `finance.ts#file_acreage_report:1979-1996` | source-verified | pass |
| Day-215 payment day is live | `programs.ts#FSA_PAYMENT_DAY:127`; `postFsaArcPlc:1516` | source-verified | pass (single-day caveat) |
| `FSA_ACREAGE_SPOT_TOLERANCE_PCT = 5` enforced | `programs.ts:923`; `#acreageSpotCheck:1748-1796`; `postFsaArcPlc:1588-1593` | source-verified | pass |
| Specific, non-destructive missed-deadline path | `file_acreage_report:1979-1995` returns `DEADLINE_PASSED` + `reason:'ACREAGE_REPORT_LATE'` with the state unchanged; Night emits `ACREAGE_REPORT_LATE` notice (`programs.ts:1559-1585`) | source-verified | pass |
| Re-filing retains the earliest persisted filing day | `file_acreage_report:2017-2018,2034-2052` | source-verified | pass |
| A current-year filing also records compliance evidence | `file_acreage_report:2019-2051` writes `complianceFiledKey`; `apply_grant:1338-1346` mirrors it | source-verified | pass |
| `close_program_documents` requires a current-year acreage report and cannot be self-attested | `tools/registry/programs.ts:1903-1936,1955-1977` | source-verified | pass (year-scope gap FA-04) |
| FSA deadlines are absent before enrolment | `observe-alerts.ts:998` gate | source-verified | **fail (FA-06)** |
| Payment occurs only on day 215 (no at-or-after fallback) | `postFsaArcPlc:1516` `if (clock.day !== FSA_PAYMENT_DAY) return state;` | source-verified | partial (prior F-06 caveat; source-confirmed, low materiality for a full 365-day run) |

## Complete trace

- **Public tool / action & exact schema.** `file_acreage_report` (`tools/registry/finance.ts:1931-1934`: domain `finance`, action `file_acreage_report`, phase `M/A/E`, generated schema). Handler keys: `crop`/`commodity`/`programId`/`cropId`, `filedAcres`/`acres`, `year`/`yearIndex` (`:1939-1952`). `close_program_documents` (`tools/registry/programs.ts:1842-1847`: domain `finance`, action `close_program_documents`, phase `M/A/E`, generated schema) reads `programId`, `requiredDocuments`, `references`, `documents` (`:1849-1897`). `apply_grant` can also file acres inline via `answers.filedAcres` (`:1210-1219,1306-1350+`).
- **Registration / availability predicate.** Both single-registered; no `available`/`prerequisite`. `finance` domain is in `DRY_RUN_DOMAINS` (`tool-domains.md:21`), so previews use `withDryRun`; programs domain is not.
- **Handler.** `file_acreage_report.invoke` validates crop/acres/year and current-year scope (`:1937-1978`), enforces the day-137 cutoff (`:1979-1996`), dedupes by `ALREADY_FILED` (`:1997-2016`), derives the earliest `filedDay` (`:2017-2018`), and writes `acreage_report:<year>:<crop>:<acres>:<day>`, `fsa_acreage_day:<year>:<crop>:<day>` and `complianceFiledKey` (`:2028-2052`). `close_program_documents.invoke` resolves the transitive closure (`programDocumentClosure`), rejects unbacked crop proofs (`NO_LOSS_RECORD`), and writes `program_doc:*` and `program_docs_closed:<programId>` (`:1898-1990`).
- **Engine mutation.** `programsState.applications` string markers only; no cash movement. The closure marker is **not year-qualified** (`programs.ts#programDocsClosedKey:806-811`; FA-04).
- **Scheduler / Night caller.** `postFsaArcPlc` reads the markers at day 215 (`programs.ts:1515-1745`) and is called from `lending-night.ts#postFsaArcPlc:129`.
- **Persisted state & invariants.** Earliest filing day preserved across corrections (`file_acreage_report:2017-2018`; `programs.ts#acreageReportDayFor:1021-1048` picks the minimum). No FSA-specific invariant.
- **Observation / alert.** `get_programs` publishes `filedAcreage`, `payment` and three dated deadlines (`:1344-1362`); `observe-alerts.ts:1006-1012` emits acreage/payment deadlines only after enrolment (FA-06); `fsaPaymentReadout` publishes `verification` from `acreageSpotCheck` (`fsa.ts:113-120,147-149`).
- **Ledger / NAV settlement.** None at this stage; filing and closure are free bookkeeping.
- **Exact source symbols.** `finance.ts#file_acreage_report`; `programs.ts#FSA_ACREAGE_REPORT_DEADLINE_DAY`, `#FSA_PAYMENT_DAY`, `#acreageReportKey`, `#parseAcreageReportKey`, `#acreageReportDayFor`, `#acreageSpotCheck`, `#FSA_ACREAGE_SPOT_TOLERANCE_PCT`, `#programDocumentClosure`, `#programDocsClosedKey`; `tools/registry/programs.ts#close_program_documents`; `observe-alerts.ts` deadline rail; `fsa.ts#fsaPaymentReadout`.
- **Evidence class.** Source-verified throughout.

## Gates

- **Exposed / Reachable:** pass — single registration, phase-visible, no hidden prerequisite; deadline caller overrides ignored/echoed.
- **Executed:** pass — both tools mutate persisted markers and return specific codes.
- **Effective:** partial — gates are live, but closure is not year-scoped (FA-04) and spot price zero is mishandled at payment (FA-09, Stage 4).
- **Observable / recoverable:** partial — specific `DEADLINE_PASSED`/`ACREAGE_REPORT_LATE` paths, but deadlines hidden pre-enrolment (FA-06).
- **Settled / durable:** pass for marker persistence; **fail** across year boundary for closure (FA-04).
- **Repeatable / economical:** not verifiable (no run).

Open findings on this stage: FA-04 (Medium), FA-06 (Medium). Cross-stage: FA-09 (Low).
