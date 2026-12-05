# 121 — FSA insolvency-recovery farmer (agent-readiness-v6)

Persona: agent driving the farm to insolvency so the season must settle FSA payment
priority, liquidation, debt discharge and a terminal recovery once. Fixed probe
config (recorded, **not runtime-probed**): seed `7`, single ruleset, standard opening
state, horizon 365 days; insolvency-trigger day intentionally not probed — reaching
bankruptcy is itself Night-driven (Stage 1). All claims **source-verified** unless
labelled historical.

## Verdict

- **Technical: PARTIALLY FUNCTIONAL (harness-only).** Trigger, priority arithmetic,
  recovery and freeze are real code, but the executing settlement exists only in the
  season harness (`terminalSettlementPosting` → manifest). No provider-visible tool
  runs it, and its ledger entries never post into farm state (FSA-01, FSA-02).
- **Economic: INERT in-run.** The scored NAV/hash are computed before the terminal
  posting and exclude its payout, so "collect the recovery" has no in-season economic
  consequence an agent can act on; the forced-basis haircuts are the real terminal cost.
- **Overall: FAIL — not agent-operable** (prompt's still-open FSA-01, Medium). The
  agent can read its doom precisely (`get_insolvency_status`) but cannot settle it.

## Index

- [01-trigger.md](01-trigger.md) — Stage 1 Trigger
- [02-priority.md](02-priority.md) — Stage 2 Priority
- [03-recovery.md](03-recovery.md) — Stage 3 Recovery
- [04-discharge.md](04-discharge.md) — Stage 4 Discharge
- [05-freeze.md](05-freeze.md) — Stage 5 Freeze
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

## Still-open item carried from the prompt

FSA-01 (Medium): the four helpers (`insolvencyRecovery`, `liquidationPriority`,
`debtDischarge`, `terminalSettlementPayout`) have no provider-visible executing tool —
only harness `terminalSettlementPosting`. Re-verified exactly, with one correction:
`terminalSettlementPayout` lives in `engine/scoring.ts:1435`, not
`engine/finance/obligations-night.ts` as §4 states (that file contains no such symbol).
Per the prompt note, the asset-class liquidation order is documented behaviour and is
**not** re-reported as a defect; the creditor-class wording discrepancy is noted in
Stage 2 only.
