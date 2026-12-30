# Prompt 121 — The FSA insolvency-recovery farmer

Static agentic-readiness audit re-derived from the current tree on 2026-12-28.

## Run frame

| Field | Value |
|---|---|
| Seed | `1` (fixed frame; no dispatcher run executed) |
| Ruleset | standard (default `mergeRunConfig` / `resolveRunConfig` in `createRun`) |
| Opening scenario | `createRun({ seed: '1' })` — year 0, day 1, morning; opening cash 10,000,000 c, operating line 5,000,000 c, debt 0 |
| Horizon | 365 days, four phases per day (`PHASE_WINDOWS`: morning, afternoon, evening, night) |
| Planned terminal trigger | `insolvent` (holding NAV < 0 on three consecutive Night passes) |
| Exact trigger day | Not runtime-observed. Source-derived bound: end of day 3 Night if NAV is negative from day 1 (`insolventDays` reaches 3); `persistent_negative_cash` needs 5 consecutive nights (day 5). Earliest possible is day 3. |

No fixed-seed public-dispatcher probe was run in this pass (no operator authorization). All runtime
behaviour below is source-verified unless explicitly labelled `committed-artifact` or `historical`.

## Overall verdict

**Partially functional — terminal mechanics are state-derived and read-only observable, but the strategy
is not agent-operable.** The trigger (`bankruptcyReason`), priority (`liquidationPriority`), recovery
(`insolvencyRecovery` → `terminalSettlementPayout`) and discharge (`debtDischarge`) are implemented as
pure functions over state and are published through the read-only `get_insolvency_status` tool. No
public tool executes the settlement: `terminalSettlementPosting` is called only by the season harness
(`executeAttempt`), returns manifest data only (nothing is posted to `state.ledger`, and
`finance.debtCents`/term loans are never cleared). The terminal freeze is functional.

Matches the still-open item noted in the prompt: **FSA-01 (Medium)** — the terminal settlement is still
posted only by the season harness and `get_insolvency_status` is read-only. The previously resolved
items (the four named symbols, asset-class liquidation order, provider-visible readout) remain resolved
and are not re-reported as open.

## Stage status

| Stage | Status | Evidence class |
|---|---|---|
| 1. Trigger | Partially functional (reachable from state; read-only observable) | source-verified |
| 2. Priority | Partially functional (pure order + post-terminal readout; no state effect) | source-verified |
| 3. Recovery | Partially functional (computed once; harness/readout only, not agent-operable) | source-verified |
| 4. Discharge | Not functional (analytic only; debt and ledger unchanged) | source-verified |
| 5. Freeze | Functional (dispatcher gate + clock freeze + read-only reads) | source-verified, committed-artifact |

## Findings

| ID | Severity | Title |
|---|---|---|
| FSA-01 | Medium | Terminal settlement is harness-only; no agent-operable settlement or discharge |
| FSA-02 | Medium | Liquidation recovery omits NAV asset buckets outside the five liquidation classes |
| FSA-03 | Low | `get_insolvency_status` advertises unrelated arguments and `dry_run` in its input schema |
| FSA-04 | Low | `get_fsa_payment` calculator mode is rejected by its closed schema |
| FSA-05 | Low | `get_insolvency_status` drops settlement `settled`/`reason` and the liquidation-window check |

## Report contents

- [stage-1-trigger.md](stage-1-trigger.md)
- [stage-2-priority.md](stage-2-priority.md)
- [stage-3-recovery.md](stage-3-recovery.md)
- [stage-4-discharge.md](stage-4-discharge.md)
- [stage-5-freeze.md](stage-5-freeze.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

## Evidence classes

- **source-verified** — read from current `src/`/`lat.md/` and, where noted, checked by running
  pure source functions (`exportToolSchemas`, `validateToolArgs`, `terminalSettlementPayout` logic).
- **committed-artifact** — dated committed test/artifact (e.g. `tests/unit/runner/bankruptcy-gate.test.ts`).
- **runtime-probed** — a fixed-seed dispatcher run. **None in this pass.**
- **historical** — earlier audit reports (`prompt_results/...`), used only as leads.

