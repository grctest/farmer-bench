# 14 — Records, logbooks and audit readiness

FarmBench has extensive **compliance evidence** — filings, certifications, spray tickets, chain audits, food-safety traceability, care ledgers and lifecycle chains (`lat.md/compliance-trade.md`, `lat.md/community-welfare.md#Animal care`, `lat.md/enterprise-economics.md#Chains and sale paths`). What is missing is the **daily recordkeeping workflow**: the routine logbook entries and document-handling decisions a farmer or delegated worker must make to stay audit-ready, and the agent's ability to perceive and act on record gaps.

## Implementation status

**Implemented (v1).** `src/farmbench/engine/operations-log.ts` adds an optional bounded operations log with agent-filed entries, records-due detection for completed field work, coverage scoring and observation alerts; `executeCommand` emits non-agent entries and `evaluateVerificationCheck` can sample filed actions. Tools are `file_log_entry` and `get_records_status`. See `lat.md/compliance-trade.md#Records and logbooks` and `tests/unit/engine/operations-log.test.ts`.

Not yet implemented: automatic log entries from every tool invocation (currently only commands and explicit filings), document freshness citations, and a per-worker filing-quality score.

## What exists today

- Compliance filings, annual audits, violations — `lat.md/compliance-trade.md#Compliance filings`.
- Certification applications, practice records, audits and premiums — `lat.md/compliance-trade.md#Certifications`.
- Documents with rules and label constraints — `lat.md/compliance-trade.md#Documents and label constraints`.
- Spray-ticket completeness scoring — `lat.md/compliance-trade.md#Application label checks` (`scoreSprayTicketInstruction`).
- Residue tests, withdrawal periods, lot traceability — `lat.md/compliance-trade.md#Food safety`.
- Chain audits and verification checks — `lat.md/compliance-trade.md#Chain audit and verification`.
- Animal care ledger and neglect detection — `lat.md/community-welfare.md#Animal care`.
- Agent memory and archival — `lat.md/agent-memory.md`.

Missing: a unified daily log / records seam where operational events (field work, input applications, animal treatments, inspections, incidents, training) are deliberately recorded by the agent, with completeness scoring and consequences at inspection time.

## The gap

Real audit readiness depends on routine discipline:

- **Daily logbooks** — recording what was done, where, by whom, with what product and under what conditions; many FarmBench actions happen without a corresponding operator record.
- **Input and spray records** — spray tickets exist, but fertilizer/manure/feed applications and seed lots are not uniformly logged in a way inspections can sample.
- **Animal treatment records** — `recordTreatment` exists, but routine health, breeding and feeding entries are not consistently tied to an auditable log.
- **Document retrieval and freshness** — `getDocument` and info dating (`lat.md/information-programs.md#Information dating`) exist; the agent should have to fetch and cite the right current document before acting.
- **Inspection sampling** — `inspectionLotteryNight` and `evaluateVerificationCheck` (`lat.md/finance-night.md#Transfers and compliance`, `lat.md/compliance-trade.md#Chain audit and verification`) should sample the agent's own records, not an abstract compliance flag.
- **Delegated recordkeeping** — a foreman or hand must file records; missing or poor entries should feed back into worker performance (`lat.md/machinery-labor.md#Hiring, morale, and comp`).
- **Record retention** — bounded history with archival, analogous to memory archival (`lat.md/agent-memory.md#Archival`).

## Why it matters for an AI agent

Recordkeeping is a *process-discipline* skill: doing the work is not enough; the agent must document it correctly and on time, delegate documentation, and survive audits. Benchmarks that only check final state miss this entirely. Tying inspection outcomes to the agent's own records makes compliance a learnable behaviour rather than a background penalty.

## Implementation sketch

1. **State seam (`lat.md/state-seams.md#Field and records`, `lat.md/state-seams.md#Herds, community, and compliance`)**: add an optional `operationsLog` — bounded, typed entries with day, actor, target, action, inputs, conditions, and a completeness score per category.
2. **Automatic + explicit logging (`lat.md/engine-support.md#Effects and commands`)**: have `executeCommand` emit a log entry for logged operations, and add an explicit `file_log_entry` tool for manually recorded observations/inspections; mark entries with whether the agent filed them.
3. **Completeness (`lat.md/compliance-trade.md#Chain audit and verification`)**: extend `evaluateVerificationCheck` to sample `operationsLog` records for the sampled operation/day, returning missing/incomplete reasons through `lat.md/error-model.md#Tool result codes`.
4. **Document workflow (`lat.md/compliance-trade.md#Documents and label constraints`, `lat.md/information-programs.md#Information dating`)**: require `getDocument` plus freshness checks before certain actions, and record the citation in the log entry.
5. **Delegation (`lat.md/scheduler.md#Supervisor hierarchy`, gap 09)**: filing records becomes a delegable chore with instruction grading; missing entries reduce worker performance and verification outcomes.
6. **Observation (`lat.md/tools.md#Observations`)**: surface "records due / incomplete" notices and upcoming inspection windows as alerts; expose `get_records_status`.
7. **Scoring (`lat.md/scoring.md#NAV and outcomes`, `lat.md/compliance-trade.md#Compliance filings`)**: inspection penalties and certification premiums depend on actual record completeness, so disciplined documentation pays.
8. **Retention/invariants (`lat.md/agent-memory.md#Archival`, `lat.md/invariants.md`)**: bound log size with archival and validate entry shape in a per-domain invariant.

## Accelerators

- `lat.md/compliance-trade.md#Chain audit and verification` already defines `allDuties`, `chainTimeCostMinutes` and verification checks — the operations log simply becomes the evidence those checks sample.
- `lat.md/compliance-trade.md#Application label checks` already scores spray-ticket completeness — extend the same scoring idea to log entries.
- `lat.md/engine-support.md#Effects and commands` gives an auditable mutation choke point where automatic log entries can be emitted.
- `lat.md/agent-memory.md#Archival` provides the bounded-archive pattern for record retention.

## Acceptance signals

- Under the same inspection seed, an agent that logs work correctly and delegates documentation avoids penalties that a careless agent incurs.
- Missing records can be traced to a specific worker/action, closing the delegation loop.
- Logging is optional and additive; runs without the operations-log seam keep current compliance behaviour and hashes.
