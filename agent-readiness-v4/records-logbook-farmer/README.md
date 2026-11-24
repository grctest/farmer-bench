# The records-and-logbook farmer — agentic readiness audit (v4)

## Scope

Fresh re-analysis of one narrow persona: an evidence-first recordkeeper whose edge is paperwork — filing operations-log entries, closing record gaps and passing inspections, audits and verification checks. In scope: all seven stages in prompt §3 (orientation, filing, gap closure, filings, verification, mail/documents, profit) and the four-phase/365-day public tool surface. Production depth behind logged actions, certification premiums and market prices are out of scope except where a record changes money or rankability, as are home life and succession.

## Method

- Read the prompt in full, then the v3 `README.md` and `findings-and-fixes.md` for this scenario and v3 stage docs as needed. v1/v2 had no folder; v3 was the baseline.
- Consulted `CHANGELOG.md` and `lat.md/agent-readiness.md` (V2, Post-v2/Final, V3 sweep, V3 findings remediation, persona sections) to learn which v3 findings were fixed after v3.
- **Every v3 finding was re-derived against CURRENT source** by opening cited `src/...` files. The one post-v3 fix that lands in this scenario is the public `record_chain_audit` tool, which closes RL-8; published profitability flags are verified bidirectionally against recomputed profit (2/3 profitable, seed 1 unprofitable), but the records-specific perverse incentives remain.
- **v3 fixed-seed probes were NOT re-run in v4 (source-verified, runtime not re-probed).** The two 365-day cash comparisons in v3 were probe-derived; only structural facts and the bidirectionally verified published flags are re-verified here. No probe result is fabricated.

## Fresh bottom line

Generic recordkeeping remains reachable and mutates real state: filing, bounded retention, coverage gaps, late-filing penalties, mail triage and chain-audit reads all work. One v3 gap is now closed — **RL-8 FIXED**: `record_chain_audit` is registered (`src/farmbench/tools/registry/foundation.ts:151-153,712,752`), so crop-duty evidence can be written. Published profitability flags are verified bidirectionally against recomputed profit (`scripts/check-reference-year.ts:13,40-55`; `docs/reference/scripted-year-baseline.json:14-44`): 2/3 profitable, seed 1 −478,835¢ `profitable:false`, seeds 2–3 +945,707/+1,469,650¢ `true`. **RL-11 stays PARTIAL** — seed 1 is unprofitable, no records-specific band exists, and a good-faith filing can still be punished.

Everything else remains open: completed recordable work orders still emit no automatic log entry (`commands.ts:1` is still `@intentional-unwired`; `work-orders.ts#completeWorkOrder:1095` does not append) — RL-1/CE-6; verification still ignores a farm with no log (`scheduler.ts:633-639` conditional) — RL-2; `missing_record` findings carry no price — RL-3; an honest empty nitrogen snapshot still triggers the 100,000c audit finding (`compliance.ts:404,469`) — RL-4; unfiled requirements are still skipped (`compliance.ts:258`) — RL-5; static deadlines are still invisible — RL-6; `file_report` still accepts a caller `filedDay` (`registry/compliance.ts:479-481`) — RL-7; mail routing is still intent-only (`letters.ts:302,332,342`) — RL-9; and the `get_records_status` schema still omits `limit` — RL-10.

## Findings at a glance

| ID | Severity | Status | Summary |
|---|---|---|---|
| RL-1 | High | still-open (CE-6) | Completed work orders emit no automatic operations-log entry. |
| RL-2 | High | still-open | Verification ignores a farm with no log; pings partial loggers. |
| RL-3 | High | still-open | `missing_record` findings carry no direct price. |
| RL-4 | High | still-open | Empty nitrogen snapshot triggers a 100,000c audit finding. |
| RL-11 | High | still-open (partial) | 2/3 profitable (seed 1 unprofitable); flags verified bidirectionally; no records reward, filing can be punished. |
| RL-5 | Medium | still-open | Unfiled compliance requirements are never penalized. |
| RL-6 | Medium | still-open | Static filing deadlines invisible in observations. |
| RL-7 | Medium | still-open | `file_report` accepts a backdatable `filedDay`. |
| RL-8 | Medium | FIXED | `record_chain_audit` tool added. |
| RL-9 | Medium | still-open | Mail routing records intent only. |
| RL-10 | Low | still-open | `get_records_status` `limit` absent from provider schema. |

## Document map

| Document | Stage |
|---|---|
| [stage-1-orientation.md](stage-1-orientation.md) | Coverage, due entries, deadline visibility |
| [stage-2-filing.md](stage-2-filing.md) | Entry shape, identity, retention, aliases |
| [stage-3-gap-closure.md](stage-3-gap-closure.md) | Completed work vs entries, inspection timing |
| [stage-4-filings.md](stage-4-filings.md) | Requirements, lateness, MMP sweeps, audit |
| [stage-5-verification.md](stage-5-verification.md) | Logged actions, chain audits, priced findings |
| [stage-6-mail-and-documents.md](stage-6-mail-and-documents.md) | Routing and program-document closure |
| [stage-7-profit.md](stage-7-profit.md) | Fixed-seed economics of complete records |
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked findings and closed v3 items |

## Severity legend

- **High** — a core mechanic pays nothing, cannot fire, silently misleads, or makes a good-faith action destroy value.
- **Medium** — the mechanic works but timing/observability/schema friction requires out-of-band knowledge.
- **Low** — bookkeeping/dead-code hygiene with limited in-season impact.
- **FIXED / still-open** — v3 status re-derived against current source; partial noted. All claims source-verified; runtime not re-probed in v4.
