# Weed-program farmer — agent readiness v6

## Overall verdict

**Partially functional.** Technical support for the weed tech tree is source-verified for orientation, mode recording, work orders, label checks and settlement, but at least one load-bearing guard (`weededRecently`) has no time window and the per-tick seedbank growth rate is not reconciled with a per-day cadence. Economic viability is **not verifiable** in a source-only audit: no fixed-seed dispatcher run was executed and no persona-specific profitability band is established.

- Technical support: Partial — the loop is registered, reachable and mostly wired, with a stale-control defect and a units imbalance.
- Economic result: Not verifiable — no runtime proof; committed artifacts report seed 1 unprofitable and seeds 2–3 profitable with no weed band.

## Scope

One narrow strategy: a resistance-aware weed-program manager over a 365-day horizon through the public tool surface. In scope: seedbank, carryover, mode rotation, mechanical weed control, tillage/rotation feedback, label gates and weed-driven profit. Out of scope: insect/disease thresholds, fertility, irrigation, marketing depth, livestock, and the farmer's home life (prompt section 5). Evidence is a current-source snapshot only; no seed/ruleset run was performed, so the persona's seed, ruleset and opening scenario are not recorded as runtime evidence.

## Method and evidence

- Read the assigned prompt in full, the non-test `lat.md/` docs, root `README.md` and `CHANGELOG.md`, then current `src/` implementation.
- Followed `TOOL_REGISTRY` → `providerVisibleTools`/`exportToolSchemas` → `availableToolsForState` → `validateToolArgs`/`normalizeToolArgKeys` → `invokeTool` → handler → engine mutation → Night → observation → ledger/scoring → invariants.
- Prior `agent-readiness-v4` material was consulted only after current-source analysis, as leads; all findings below were re-derived from current source.
- No `bun test`, check chain, CLI commands, scripts, runtime probes, or live providers were run.
- Evidence labels used: **source-verified**, **committed-artifact**, **historical**. Nothing is labelled runtime-probed.

## Severity counts

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 1 |
| Medium | 1 |
| Low | 0 |

## Stage documents

| Stage | Verdict | Document |
|---|---|---|
| 1 Orientation | Partially functional | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 Seedbank and carryover | Partially functional | [stage-2-seedbank-and-carryover.md](stage-2-seedbank-and-carryover.md) |
| 3 Mode rotation | Partially functional | [stage-3-mode-rotation.md](stage-3-mode-rotation.md) |
| 4 Mechanical control | Partially functional | [stage-4-mechanical-control.md](stage-4-mechanical-control.md) |
| 5 Tillage and rotation | Partially functional | [stage-5-tillage-and-rotation.md](stage-5-tillage-and-rotation.md) |
| 6 Label gates | Partially functional | [stage-6-label-gates.md](stage-6-label-gates.md) |
| 7 Profit | Not verifiable | [stage-7-profit.md](stage-7-profit.md) |

## Top open issues

- **WF-08 (Medium):** `weededRecently` in `src/farmbench/engine/agronomy.ts:197` marks a field controlled for any completed weed work order with no time window, so one pass suppresses seedbank escape indefinitely.
- **WF-02 (High):** `advanceWeedSeedbank` in `src/farmbench/engine/soil.ts:1066` runs on each agronomy tick with +0.06 escape growth, but the nightly caller at `src/farmbench/engine/agronomy.ts:736` does not reconcile tick and day cadence; source arithmetic shows saturation within days without control.

## Links

- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)
