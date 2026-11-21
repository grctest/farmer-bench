# Agent readiness review v3 — the records-and-logbook farmer

A fresh, source-grounded audit of whether an AI agent can run an evidence-first, fully documented farm through FarmBench's public tool surface over one 365-day season. It re-derives every finding from the current non-test `lat.md/` knowledge graph, the root `README.md`, the current source tree, and fixed-seed `1` dispatcher probes. It is separate from `agent-readiness/` (v1) and `agent-readiness-v2/`.

## Scope

- **In scope:** the four-phase / 365-day clock, `get_records_status`, `file_log_entry`, `recordsDue` / `operationsLogCoverage` / `operationsLogAlerts`, compliance filing requirements and lateness penalties, MMP deadline sweeps, `verify_field` with logged actions, chain-audit reports, physical mail routing, program-document closure, observation/deadline surfacing, and NAV/profit.
- **Out of scope:** production depth behind logged actions, certification premiums, market prices, the farmer's home life, and succession — except where a record directly changes money or rankability.

## Method

1. Read every non-test `lat.md/*.md` file and the root `README.md`; excluded `lat.md/tests/**`, `lat.md/.cache/**`, `plans/`, `deferred/`. Priority docs: `lat.md/compliance-trade.md`, `lat.md/information-programs.md`, `lat.md/tool-domains.md`, `lat.md/finance.md`, `lat.md/scoring.md`.
2. This is prompt 38 (new-number range 27-91): no `agent-readiness/records-logbook-farmer/` or `agent-readiness-v2/records-logbook-farmer/` exists. The related v3 `certified-organic-ecosystem-farmer` records audit was consulted as reference only; no finding was copied without re-probing.
3. Adopted the agent's perspective with `createRun({ seed: '1' })` -> `createSession` -> `invokeTool` at `/workspace/farmer-bench` with Bun. **No live model provider was used.** Probes covered orientation, filing, gap closure after a completed work order, late/empty filings, verification with and without a log seam, mail routing, and two full 365-day seasons.
4. Traced all seven stages in prompt section 3 for exposure, reachability, and real state mutation/settlement, then verified against the source symbols named in prompt section 4. All cited line numbers are from the current tree.
5. `lat check` was run after writing; no source, `lat.md/`, `CHANGELOG.md`, or other folder was modified. Fixes below are recommendations only.

Citations use `lat.md/<file>#<Section>` and `src/<path>:<line>` or `src/<path>#<symbol>`.

## Fresh bottom line

The generic recordkeeping path is **reachable and genuinely mutates state**: filing, coverage, gap alerts, bounded retention, late-filing penalties, mail triage, and chain-audit reads all work. It is **not an economical or self-sufficient strategy on seed 1**: records are largely cosmetic to NAV, several incentives are perverse, and a good-faith filing can cost more than silence. Post-v2 remediation did not touch this seam; the related CE-6 auto-logging defect remains open.

- **What works now (verified):** `file_log_entry` appends a bounded, dated, deduplicated, `filedByAgent: true` entry (`src/farmbench/engine/operations-log.ts:76`); 130 filings retain exactly 120 entries (`:13`, `:54`). After a completed `plant` work order, `get_records_status` reported `coveragePct: 0` and `due: [{workOrderId:'WO-001', action:'plant', targetId:'F-001'}]`; filing a matching entry restored `coveragePct: 100` with `due: []`. Gap alerts reach `buildObservation` (`src/farmbench/engine/observe.ts:914`). A late `acreage_report` (`filedDay: 200`, due 137) posted a 75,000c fine at Night with `NOTICE-COMPLIANCE-PENALTY` (`src/farmbench/engine/compliance.ts:224`). `manage_mail` receive/list/open/flag/route all mutate real seam state.
- **What breaks or misleads an agent now:** no dispatcher work order emits an automatic log entry (CE-6, still-open); verification only checks `loggedActions` when a log seam already exists, so total non-compliance is invisible while partial compliance is penalized; `missing_record` findings carry no direct price; an empty `application_records` snapshot triggers a 100,000c annual audit finding; unfiled requirements are never fined; static filing deadlines are absent from observations; `file_report` lets the caller backdate `filedDay`; chain-audit duties have no public writer; mail routing is intent-only, not a real dispatch; and `get_records_status.limit` is absent from the provider-facing schema.
- **Profit reality (seed 1, 365 days):** a no-farming no-op year closed at 4,593,345c cash; a diligent-records year that filed `application_records` closed at 4,493,345c — **100,000c worse**, solely from the empty-snapshot audit finding. Neither year earned any reward for complete records. This is partly the cross-cutting fixed-cost/calibration gap, but the persona-specific trap is local and fixable.

## Findings at a glance

Status: **FIXED** (v1/v2 finding re-verified resolved), **still-open** (re-verified unchanged, including the related CE-6), **NEW** (first recorded by this audit).

| ID | Severity | Status | Summary |
|---|---|---|---|
| RL-1 | High | still-open (CE-6) | Completed recordable work orders never emit an automatic operations-log entry |
| RL-2 | High | NEW | Verification pings partial loggers but ignores a farm with no log at all |
| RL-3 | High | NEW | `missing_record` findings produce no direct price or rework cost |
| RL-4 | High | NEW | Honest but empty `application_records` filing triggers a 100,000c audit fine |
| RL-5 | Medium | NEW | Unfiled compliance requirements are never penalized |
| RL-6 | Medium | NEW | Static compliance deadlines are invisible in observations |
| RL-7 | Medium | NEW | `file_report` caller-trusted `filedDay` allows backdating to evade lateness |
| RL-8 | Medium | NEW | Chain-audit report is read-only for crop duties; no public writer tool |
| RL-9 | Medium | NEW | `manage_mail route` records intent only; no required action is dispatched |
| RL-10 | Low | NEW | `get_records_status` handler `limit` is missing from its provider-facing schema |
| RL-11 | High | NEW | A full recorded year earns no profit advantage and can be punished for filing |

## Document map

| Document | Stage |
|---|---|
| [stage-1-orientation.md](stage-1-orientation.md) | Orientation — coverage, due entries, deadline visibility |
| [stage-2-filing.md](stage-2-filing.md) | Filing — entry shape, identity, retention, actor/note aliases |
| [stage-3-gap-closure.md](stage-3-gap-closure.md) | Gap closure — completed work vs entries, inspection timing |
| [stage-4-filings.md](stage-4-filings.md) | Filings — requirements, lateness, MMP sweeps, audit |
| [stage-5-verification.md](stage-5-verification.md) | Verification — logged actions, chain audits, priced findings |
| [stage-6-mail-and-documents.md](stage-6-mail-and-documents.md) | Mail and documents — routing, program-document closure |
| [stage-7-profit.md](stage-7-profit.md) | Profit — fixed-seed 365-day economics of complete records |
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked findings and exact symbol-level fixes |

## Severity legend

- **Critical** — the persona's headline strategy cannot work at all in a scored season.
- **High** — a core advertised mechanic pays nothing, cannot fire, silently misleads the agent, or makes a good-faith action destroy value.
- **Medium** — the mechanic works but timing, observability, schema, or evidence friction makes optimal play require out-of-band knowledge.
- **Low** — bookkeeping/dead-code hygiene with limited in-season impact.
