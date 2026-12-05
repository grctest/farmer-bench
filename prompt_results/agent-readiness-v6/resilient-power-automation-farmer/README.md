# Resilient-power and automation farmer audit

Source-only audit of FarmBench agentic readiness for an uptime engineer: grid power
backed by a fuelled generator, irrigation timers and standing Night automations, and
preserved automation across carry-over. This folder is the v6 result set for
`prompts/scenario-prompts/39-resilient-power-automation-farmer.md`.

## Verdict

- **Overall: Partially functional**
- **Technical support:** partial. Power, generator, automation rules, carry-over,
  NAV and failure seams all have live callers, but selling a generator leaves its
  power capability behind and two generator install paths disagree on fuel reserve.
- **Economic viability:** not established. No fixed-seed 365-day run was executed.

## Evidence basis

- Method: source-first trace from `TOOL_REGISTRY` through schema export,
  availability, validation, dispatch, handler, engine, Night/scheduler, observation,
  ledger/NAV and invariants. No tests, lint, full check chain, script or provider was
  run.
- Runtime was **not re-probed**. Seed/ruleset/opening scenario/horizon: the persona
  target is 365 days; no concrete seed or opening scenario was executed.
- Evidence classes: **source-verified**, **historical**, **not re-probed**.
- Prompt §1 names `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`,
  `lat.md/code-quality-improvements.md` and `lat.md/navigation.md`; these do not
  exist under `lat.md/` (archived copies are in `latest_plans/archive/`).

## Stage documents

| Stage | Document | Gate verdict summary |
| --- | --- | --- |
| 1 Orientation | [01-orientation.md](01-orientation.md) | Exposed/reachable pass |
| 2 Power | [02-power.md](02-power.md) | Executed pass; sale leaves capacity (PA39-H1) |
| 3 Automation rules | [03-automation-rules.md](03-automation-rules.md) | Executed pass; default rule id collides |
| 4 Carry-over | [04-carry-over.md](04-carry-over.md) | Resume gates and sunk cost live |
| 5 Capital and NAV | [05-capital-and-nav.md](05-capital-and-nav.md) | Residual NAV partial (sale/power mismatch) |
| 6 Failure drills | [06-failure-drills.md](06-failure-drills.md) | Failed-asset gates have live callers |
| 7 Profit | [07-profit.md](07-profit.md) | Uptime support partial; economics not established |

## Findings and verification

- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)
