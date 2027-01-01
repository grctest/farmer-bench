# Prompt: The dead-stock and disposal farmer

Audit of `prompts/scenario-prompts/69-dead-stock-disposal-farmer.md` at
`agent-readiness-v6`.

## Current verdict (post-remediation, 2026-12-31)

**Functional.** All 14 findings (F1–F14) are implemented and verified against
current source. Disposal pairing is durable across care-ledger eviction, a
carcass backlog is priced from the oldest outstanding death, the duplicate
Night waste-inspection authority is removed in favour of one pass, both disposal
paths retire dead individuals, the standing disposal method no longer grants a
free risk reduction, and the waste inspection is seeded, previewable and applies
its standing hit. See [findings-and-fixes.md](findings-and-fixes.md) for the
per-finding implementation status and [verification.md](verification.md) for the
exact commands and results.

- **Technical support:** functional. Core disposal loop is registered, reachable,
  live on the Night close, durable via movement stamps, and the public disposal
  tools clear both the clock and the deadstock sale gate.
- **Economic result:** source arithmetic is internally consistent (prompt < late
  < neglected); a fixed-seed 365-day runtime probe was not executed in this
  remediation pass.

## Pre-remediation snapshot (2026-12-29 audit)

Everything below in this section records the original source-only audit. It is
preserved as evidence and is superseded by the post-remediation status above.

### Overall verdict (pre-remediation)

**Partially functional.**

- **Technical support:** partially functional. The core disposal loop exists,
  is registered, reachable and live on the Night close (`advanceDisposalCompounding`
  through `createFinanceSystem`), and both public disposal tools write the shared
  `dispose` care duty that stops the clock. Material defects remain: the disposal
  pairing is not durable across care-ledger eviction (F1), an overdue backlog is
  priced off the *newest* rather than the *oldest* carcass (F2), two live Night
  waste-inspection authorities disagree and double-charge (F3/DS-04), the
  `manage_predation` disposal path does not clear dead individual rows (F4), and
  the disposal-method factor applies for free with no carcass pending (F5).
- **Economic result:** **not verifiable.** No fixed-seed 365-day run was
  executed (no operator authorization for a runtime probe). Source arithmetic
  bounds the charge ladder but does not establish persona profitability.

## Run identity this audit refers to

| Field | Value |
|---|---|
| Horizon | 365 days (four phases/day, `M/A/E/N`) |
| Ruleset | `realism_v1` (sole literal in `src/farmbench/engine/state/advanced-systems-state.ts#RulesetId`) |
| Seed | not run (fixed-seed probe not authorized) |
| Opening scenario | `src/farmbench/engine/scenario.ts#buildStartingState` — H-001 layer flock, 60 head, health 100, no care ledger, no `waste` seam, no predation registration |
| Livestock detail | `individual` (default for `realism_v1`, `resolveLivestockDetail`) |

## Evidence classes

Every material claim in this report carries one of: **source-verified**
(read from current `src/`/`lat.md/`), **committed-artifact** (checked-in data
or test asserting a dated expectation), **runtime-probed** (none in this
pass), **historical** (prior-audit text, used only as a lead).

This pass is **source-only**; see [verification.md](verification.md) for the
anchor verification ledger.

## Report contents

- [README.md](README.md) — this index and verdict
- [01-orientation.md](01-orientation.md) — deaths, undisposed stock, severity, deadlines, enabling tools
- [02-deadlines.md](02-deadlines.md) — 24–72 h windows, late fines, compounding
- [03-method-choice.md](03-method-choice.md) — `husbandry_task` vs `manage_predation` disposal
- [04-compounding.md](04-compounding.md) — Night fines, cap, complaints, outbreak, cash clamp, ruleset
- [05-pathogen-risk.md](05-pathogen-risk.md) — method/hygiene → disease introduction, deadstock sale gate
- [06-inspection.md](06-inspection.md) — waste-duty sampling, outcomes, notices, live callers
- [07-profit.md](07-profit.md) — prompt vs late vs method choice vs neglect
- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings, exact fixes, regression scenarios
- [verification.md](verification.md) — symbol anchors, evidence matrix, what was not probed

## Gate summary — pre-remediation snapshot (source-verified, 2026-12-29)

| Gate | Result | Why |
|---|---|---|
| Exposed | pass | `manage_predation` (order 95.4), `husbandry_task` (order 90), `get_waste_status` (order 40) each registered once, phase-gated, provider-visible, schemas admit `method`/`method`+`disposalMethod` |
| Reachable | partially | `manage_predation action=dispose` requires a free `register` first; `husbandry_task task=dispose` needs a herd; no cash gate beyond the fee; no hidden inventory requirement except compost's fresh bedding |
| Executed | pass (source) | both handlers mutate state, record the same `dispose` care duty, post balanced ledger entries |
| Effective | partially | the disposal clock is cleared by care-task pairing, but the pairing is capped at 20 records (F1) and the readout's `disposed` flag is weaker than the pairing (F6) |
| Observable / recoverable | partially | `get_observation.sales.disposal` + `get_herd_status.disposalCompoundingPreview` + `DEAD_STOCK_OVERDUE`/`DEAD_STOCK_OVERDUE` alert; but `disposal.enablingTool` is `manage_livestock` (no dispose action, DS-02 still open) and there is no read-only waste-inspection preview (DS-04) |
| Settled / durable | partially | `payOrAccrue` → `fines`/`cash`/`accounts_payable`, NAV counts payables; invariants check `disposalCompoundedMovementIds`; the care ledger eviction breaks durability (F1) |
| Repeatable / economical | not verified | no fixed-seed 365-day probe; source defects (F1–F5) break repeatability |

## Method

Read `lat.md/` (non-test Markdown under `lat.md/`) plus root `README.md` and
`CHANGELOG.md` first, then traced `TOOL_REGISTRY` → `providerVisibleTools` /
`exportToolSchemas` → `availableToolsForState` → `normalizeToolArgKeys` /
`validateToolArgs` → `invokeTool` → handler → engine mutation → Night/scheduler
→ observation → ledger/NAV → invariants. No source, test, catalog, config or
`lat.md/` file was modified.
