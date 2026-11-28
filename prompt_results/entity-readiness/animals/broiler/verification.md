# Verification — broiler

Seed/ruleset/scenario/horizon: not pinned by a runtime run. A fixed-seed public-dispatcher probe was **not** performed (no explicit operator authorization). All conclusions are source-verified; `bun test` and the full check chain were not run, per prompt §2.

Method: `TOOL_REGISTRY` → `providerVisibleTools`/`exportToolSchemas` → `availableToolsForState` → `validateToolArgs`/`normalizeToolArgKeys` → `invokeTool` → handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants; caller search for each named helper.

Source can prove: placement caps (`HERD_CAPACITY_CAPS.broiler=2500`, minimum 300 in `HERD_MIN_CAPACITY_CAPS:1332-1337`), phase boundaries (`BROILER_PHASES:112-127`), 21-day incubation (`poultry.ts:23,212`), 63-day/3.5 kg curve (`livestock-growth.ts:51-62`), ration/switch/heat consumption at tick (`livestock-husbandry.ts:214,290,372`, `livestock-tick.ts:236`). It cannot prove a `--seed 1` dispatcher success or batch profitability.

Committed artifacts are dated evidence only and were not used for current status.

Severity rule: Critical (core-loop blocker/state corruption/money mint), High (advertised capability dead/materially misleading), Medium (partial mechanic/hidden state/agent friction), Low (localized drift). Regression scenarios are in `findings-and-fixes.md`.
