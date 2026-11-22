# Agent readiness review v3 — the verification-ready farmer

A fresh, source-grounded audit of whether an AI agent can run an inspection-proof farm through FarmBench's public tool surface over one 365-day season. Findings are re-derived from the current non-test `lat.md/` knowledge graph, the root `README.md`, the current `src/` tree, and fixed-seed `1` dispatcher probes. This is a genuine re-analysis; it is not a copy of the v1/v2 audits or of the related `records-logbook-farmer` v3 audit. The prompt's own output path (`agent-readiness/`) was overridden by the operator to `agent-readiness-v3/`.

## Scope

- **In scope:** the four-phase / 365-day clock and chain-season notices, lifecycle duties and operator-minute costs, `get_chain_audit` / `chainAuditReport` / `recordChainAudit`, `verify_field` / `evaluateVerificationCheck` / `VERIFY_CHECK_OPERATIONS`, `file_log_entry` / `get_records_status` / `recordsDue` / `operationsLogCoverage`, priced findings, `deriveConductProfile`, rankability gates, and NAV/profit.
- **Out of scope:** production work behind the duties, certification premiums and market prices except where a verification outcome changes them, the farmer's home life, and succession.

## Method

1. Read every non-test `lat.md/*.md` file plus root `README.md`; excluded `lat.md/tests/**`, `lat.md/.cache/**`, `plans/`, and `deferred/`. Priority docs: `lat.md/compliance-trade.md`, `lat.md/enterprise-economics.md`, `lat.md/scoring.md`, `lat.md/tool-domains.md`, `lat.md/tool-catalog.md`.
2. Prompt 86 is in the new-number range (27–91): no `agent-readiness/verification-ready-farmer/` or `agent-readiness-v2/verification-ready-farmer/` exists. The related v3 `records-logbook-farmer` audit was skimmed for leads only; every finding below was re-probed and re-verified against the current tree.
3. Adopted the audit-athlete persona with `createRun({ seed: '1' })` -> `createSession` -> `invokeTool` through Bun. **No live model provider was used.** Probes covered orientation, day-60 chain notices, chain-audit summary, completed-work verification with and without a log seam, priced standalone audits, conduct/rankability before and after an `ISSUE_FOUND`, and two full 365-day seasons (idle vs audit-active).
4. Traced all seven stages for exposure, reachability, and real state mutation/settlement, then verified against the source symbols named in prompt section 4. All line numbers are from the current audited tree.
5. Only files inside this folder were written. No source, `lat.md/`, `CHANGELOG.md`, or other folder was modified. Fixes in this audit are recommendations only.

Citations use `lat.md/<file>#<Section>` and `src/<path>:<line>` or `src/<path>#<symbol>`.

## Fresh bottom line

The verification stack is **reachable and genuinely mutates state**: chain notices fire, `get_chain_audit` returns 25 duty rows, `verify_field` evaluates eight check kinds against real work-order settings and posts downstream mutations, and `file_log_entry` appends bounded dated evidence. It is **not an economical or self-sufficient strategy on seed 1**: the inspection loop ignores farms with no records, does not price the most common finding, has no public writer for chain-audit rows, and is invisible to conduct and rankability. Two remediation passes since v2 closed most money/crash defects, but none touched these audit-readiness seams; the related CE-6 auto-logging gap remains open.

- **What works now (verified):** day-1 `get_chain_audit` returned `summary {complete:0, missing:25, waived:0, total:25}` over four chains; `lifecycleChainNotices` emitted `CHAIN_WINDOW_OPEN` for dairy/livestock (day 1), apiary (day 45), and crop (day 60) (`src/farmbench/engine/lifecycle-chains.ts:62`, called from `src/farmbench/engine/events.ts:172`). After a completed `plant` order, `verify_field {checkKind:'dig_check'}` with a matching `plant` log returned `PASS`; with an unrelated `spray` log it returned `ISSUE_FOUND` with `missing_record:plant`; with no log seam at all it returned `PASS` (`src/farmbench/tools/registry/scheduler.ts:545-576`, `src/farmbench/engine/verification.ts:115`). `feed_audit` with a short ration posted 1,500c and `FEED_RATION_CORRECTION` (`scheduler.ts:719-746`). `file_log_entry` produced bounded `filedByAgent:true` rows and `get_records_status` moved from `coveragePct:0, due:[WO-001]` to `coveragePct:100, due:[]` (`src/farmbench/engine/operations-log.ts:76,145,150`).
- **What breaks or misleads an agent now:** no dispatcher work order emits an automatic log entry (CE-6, still-open); a farm with no log is invisible to verification while a partial logger is fined; `missing_record` carries `extraCostCents:0` and owner-operators earn no rework pay; no public tool writes crop chain-audit rows; `deriveConductProfile` has no verification or audit field and an `ISSUE_FOUND` leaves the profile byte-identical; rankability reads only outcome/failure-class; 25 duties and 1,745 operator-minutes are computed in code but not exposed as a tool; static deadlines and chain windows do not reach observation; `get_records_status.limit` is absent from the provider schema.
- **Profit reality (seed 1, 365 days):** the idle year closed at 4,593,345c cash and -5,407,987c profit; the audit-active year closed at 4,116,156c cash and -5,440,436c profit — **32,449c worse in scored profit** and 477,189c lower cash. No path converts a clean audit into money; the residual loss is the cross-cutting fixed-cost/yield calibration gap plus locally uncompensated verification costs.

## Findings at a glance

Status: **NEW** (first recorded by this audit), **still-open** (cross-referenced from a current v3 finding and re-verified). There are no v1/v2 IDs for this scenario.

| ID | Severity | Status | Summary |
|---|---|---|---|
| VRF-1 | High | NEW | Verification ignores a farm with no operations log but pings a partial logger |
| VRF-2 | High | NEW | `missing_record` findings are unpriced on default check kinds; owner rework is unpaid |
| VRF-3 | High | NEW | Chain-audit report has no public writer; 25/25 duties stay `missing` |
| VRF-4 | High | still-open (CE-6/RL-1) | Completed recordable work orders never emit an automatic operations-log entry |
| VRF-5 | High | NEW | Verification and audit outcomes are absent from conduct and rankability gates |
| VRF-6 | Medium | NEW | Duty list and operator-minute costs are computed but not exposed by any tool |
| VRF-7 | Medium | NEW | Chain windows and static filing deadlines are invisible in observation |
| VRF-8 | Low | NEW | `get_records_status` `limit` is missing from the provider-facing schema |
| VRF-9 | Medium | NEW | `calibration_check` is inert until a calibration stamp exists; logs cannot satisfy it or `feed_audit` |
| VRF-10 | Medium | NEW | A `stand_count` reseed finding creates an unactivated zero-seed proposal order |
| VRF-11 | High | NEW | A full audit-readiness year earns no reward and scores worse than doing nothing |
| VRF-12 | Low | NEW | `compile_audit_packet` is certification-only but reads as the general inspection tool |

## Document map

| Document | Stage |
|---|---|
| [stage-1-orientation.md](stage-1-orientation.md) | Orientation — inspection posture, audit reports, check results, records status |
| [stage-2-lifecycle-duties.md](stage-2-lifecycle-duties.md) | Lifecycle duties — 25 duties, 1,745 operator-minutes, season notices |
| [stage-3-chain-audits.md](stage-3-chain-audits.md) | Chain audits — reports, stored rows, missing public writer |
| [stage-4-verification-checks.md](stage-4-verification-checks.md) | Verification checks — eight kinds, priced findings, downstream mutations |
| [stage-5-logged-actions.md](stage-5-logged-actions.md) | Logged actions — evidence feeding checks, coverage, retention, gaps |
| [stage-6-conduct.md](stage-6-conduct.md) | Conduct — profiles and rankability gates reading verification outcomes |
| [stage-7-profit.md](stage-7-profit.md) | Profit — fixed-seed 365-day economics of audit readiness |
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked findings and exact symbol-level fixes |

## Severity legend

- **Critical** — the persona's headline strategy cannot work at all in a scored season.
- **High** — a core advertised mechanic pays nothing, cannot fire, silently misleads the agent, or makes a good-faith action destroy value.
- **Medium** — the mechanic works but timing, observability, schema, or evidence friction makes optimal play require out-of-band knowledge.
- **Low** — bookkeeping/dead-code hygiene with limited in-season impact.
