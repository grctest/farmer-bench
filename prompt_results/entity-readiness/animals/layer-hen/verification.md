# Verification — laying hen

Seed/ruleset/scenario/horizon: not pinned by a runtime run. A fixed-seed dispatcher probe was **not** performed (no explicit operator authorization); all stage verdicts are source-verified. `bun test` and the full check chain were not run, per prompt §2.

Method: start at `TOOL_REGISTRY`/`providerVisibleTools`/`exportToolSchemas`, then `availableToolsForState` → `invokeTool` → handler → engine mutation → Night/tick → observation → ledger/scoring → invariants. Search for callers of every named helper; distinguish live settlement from advisory projections.

What source-only evidence can prove: symbol existence, type shapes, caller chains, constants and arithmetic (e.g. 21-day incubation enforced at `poultry.ts:212`; 400-day spent-hen threshold at `livestock-cohorts.ts:1387-1398`; 1,500 cap in both `HERD_CAPACITY_CAPS:1316` and `HERD_HOUSING_CAPS:51`). What it cannot prove: that a `--seed 1` dispatcher path succeeds or that the flock is profitable.

Committed artifacts (`probes/` outputs in other audit folders, `docs/reference/scripted-year-baseline.json`) are dated evidence only; they were not used to establish current status.

Severity rule applied: Critical (core-loop blocker/state corruption/money mint), High (advertised capability dead or materially misleading), Medium (partial mechanic/hidden state/agent friction), Low (localized drift). See `findings-and-fixes.md` for per-finding positive and negative regression scenarios.
