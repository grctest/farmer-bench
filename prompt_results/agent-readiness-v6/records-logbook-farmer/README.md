# Records-and-logbook farmer audit

Source-only audit of FarmBench agentic readiness for an evidence-first recordkeeper:
file operations-log entries, close recordable gaps, and pass inspections, audits and
verification checks on evidence rather than flags. This folder is the v6 result set
for `prompts/scenario-prompts/38-records-logbook-farmer.md`.

## Verdict

- **Overall: Partially functional**
- **Technical support:** partial. The logbook, verification, mail routing and
  compliance sweep seams exist and have live callers, but two published filing
  obligations cannot post their advertised penalties when never filed, and
  chain-audit evidence accepts unbound agent rows.
- **Economic viability:** not established. No fixed-seed 365-day run was executed.

## Evidence basis

- Method: source-first trace from `TOOL_REGISTRY` through schema export,
  availability, validation, dispatch, handler, engine, Night/scheduler, observation,
  ledger/NAV and invariants. No tests, lint, full check chain, script or provider was
  run.
- Runtime was **not re-probed**. Seed/ruleset/opening scenario/horizon: the persona
  target is 365 days; no concrete seed or opening scenario was executed.
- Evidence classes: **source-verified**, **historical**, **not re-probed**. No
  committed artifacts were used as proof.
- Prompt §1 names `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`,
  `lat.md/code-quality-improvements.md` and `lat.md/navigation.md`; these do not
  exist under `lat.md/` (archived copies are in `latest_plans/archive/`).

## Stage documents

| Stage | Document | Gate verdict summary |
| --- | --- | --- |
| 1 Orientation | [01-orientation.md](01-orientation.md) | Exposed/reachable pass; status readout bounded |
| 2 Filing | [02-filing.md](02-filing.md) | Executed pass; unbound duplicate entries allowed |
| 3 Gap closure | [03-gap-closure.md](03-gap-closure.md) | Live machine path exists; due matching over-clears (M-38-1) |
| 4 Filings | [04-filings.md](04-filings.md) | Partial: missing dynamic filings are never penalized |
| 5 Verification | [05-verification.md](05-verification.md) | Verification strict; chain-audit evidence weak |
| 6 Mail and documents | [06-mail-and-documents.md](06-mail-and-documents.md) | Routing dispatches real engine effects |
| 7 Profit | [07-profit.md](07-profit.md) | Penalty/credit seams exist; persona economics not established |

## Findings and verification

- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)
