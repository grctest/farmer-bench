# Stage 3 — Best time to engage

**Bottom line:** The agent can see the filing deadline (day 30), operating-line due day (275) and covenant check day (306) with enabling tools before committing. But `lenderReviewWindowOpen` is a read-only predicate: `file_lender_package` accepts no day and performs no window check, so filing inside days 1–30 earns exactly the same terms as filing on day 300. **Partially functional; the "best time" is observable but consequenceless.**

## Full trace

| Trace element | Reality | Exact source symbols | Evidence class |
|---|---|---|---|
| Public tool / action + exact schema | `file_lender_package` with `documents: string[]` filtered against the six names; no `day`, `backdate` or window argument exists in the closed schema | `tools/registry/finance-credit.ts:437-479`; `input-schema-fallbacks.ts:309-316` | SV |
| Registration / availability predicate | M/A/E on every day; no `available` predicate on clock or package state | `finance-credit.ts:437-441`; `registry.ts:498-517` | SV |
| Handler | Appends `lender_doc:<doc>` keys idempotently; returns `filedCount` | `finance-credit.ts:443-478` | SV |
| Engine mutation | None keyed to day; package status is a set-membership check over filed strings | `engine/lender.ts:86-94` | SV |
| Scheduler / Night caller | Covenant checking begins at `clock.day >= COVENANT_CHECK_DAY` when at least one document is filed; no day-1/30 gating | `engine/lender.ts:689-697`; `engine/finance/lending-night.ts:148-149` | SV |
| Persisted state + invariants | Filed documents are not year-scoped; a day-1 filing in year 0 satisfies every later year | `lender.ts:359,385-393`; `finance-credit.ts:460-464` | SV |
| Observation / alert | `namedDeadlines` publishes `lender:review` (day 30, `file_report`), `lender:line` (day 275, `get_lender_status`), `lender:covenant` (day 306, `get_lender_status`); `get_lender_status` also returns `reviewWindowOpen` | `engine/observe-alerts.ts:681-704`; `tools/registry/finance.ts:984` | SV |
| Ledger / NAV settlement | Filing itself posts nothing; only downstream breach waiver / guarantee postings move cash | `finance-credit.ts:443-479`; `lender.ts:717-740` | SV |
| Design intent | Prompt expects a complete package filed in days 1–30 to earn full terms, with window/deadlines visible before committing | `plan-prompt/contractors-17-farm-lender.md:49`; `lender.ts:16-20,97-105` | CA/SV |

## Evidence matrix

| Claim | Evidence class | Source |
|---|---|---|
| Day 1–30 / 275 / 306 constants exist | SV | `lender.ts:17-23,77` |
| Deadlines observable with enabling tools | SV | `observe-alerts.ts:681-704` |
| `lenderReviewWindowOpen` live | SV — but only in a read tool | `finance.ts:984`; no other caller |
| Filing inside the window earns full terms | **Fails** | `file_lender_package` has no day input (`finance-credit.ts:443-479`); `operatingLineLimit` ignores day (`lender.ts:213-233`) |
| Agent can backdate a filing to day 1 | **Fails (safe)** | No day argument exists to forge |
| One filing covers all years | SV | `lender.ts:386-393` (no year prefix) |

## 7 gates

| Gate | Result | Note |
|---|---|---|
| Exposed | Pass | — |
| Reachable | Pass | — |
| Executed | Pass | Filing writes real markers |
| Effective | Fail | Window has no effect on terms (FL-03, FL-11) |
| Observable/recoverable | Pass | Three deadlines plus status readout |
| Settled/durable | Pass | Marker persists |
| Repeatable/economical | Fail | Early filing has no economic advantage |

Related findings: **FL-03**, **FL-11**.
