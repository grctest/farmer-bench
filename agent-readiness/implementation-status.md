# Implementation status

This document records what was actually changed after the agent-readiness audit, what was verified, and what remains open.

## Implemented

### F1 — Husbandry fee postings (critical, fixed)

- `src/farmbench/tools/livestock/registry-livestock-husbandry.ts` — the three fee-charging actions (`pregnancy_check`, `assist_birth`, `call_vet`) now compute `finance.cashCents` from the **newly posted** `ledger` instead of the stale `state.ledger`.
- `tests/unit/engine/livestock-husbandry-cash.test.ts` — new regression suite (3 tests) asserting cash/ledger equality and a successful `end_phase` after each action.
- `lat.md/tests/unit-engine.md` — new spec section with three leaf specs backing the tests.
- Verified: 3 new tests pass; 40 related livestock tests pass.

### F3 — Agent-facing tool guidance (high, fixed)

- `src/farmbench/providers/prompt.ts`:
  - `PROMPT_TEMPLATE_LINES` now carries the load-bearing rules the text-only protocol previously omitted: machine/operator activation binding, machine-breakdown repair + reactivation, crop windows + `frostOverride`, reflection blocks `end_phase`, and "batch reads, each round is charged".
  - All template lines are now emitted (the "Evening-only tools" line previously existed in the constant but was never rendered).
  - `CORE_TOOL_ARGUMENTS` now documents `activate_work_order(id, machineId, operatorId)`, `store_grain(lotId, structureId)`, `haul_load(lotId, quantity)`, and `schedule_delivery(lotId, quantity)`.
  - Today's transcript is capped to the last 10 entries and no longer embeds a 64-char prompt fingerprint per entry, which had pushed long days past the default 12k-character window and caused `CONTEXT_OVERFLOW`.
  - Dead `renderToolSignatures` / `asRecordRecord` code removed.
- `tests/unit/providers/protocol-fidelity.test.ts` — stale cheat-sheet assertions updated and extended to cover the new guidance.
- Verified: all 62 provider tests pass; typecheck clean.

### F4 — Work-order recovery alerts (high, mitigated)

- `src/farmbench/engine/observe.ts` — a `paused_operator` order with reason `machine breakdown` now produces an alert naming `repair_machine` then `activate_work_order`; weather pauses name `activate_work_order`.
- `tests/unit/engine/work-order-recovery-alerts.test.ts` + new spec section in `lat.md/tests/unit-engine.md`.
- The deliberate engine design (no auto-resume, 21-day auto-cancel) is unchanged; the agent is now told the recovery path.

### F5 — Tool-surface hygiene (medium, fixed)

- `src/farmbench/tools/registry/foundation.ts` — removed dead `NOT_IMPLEMENTED` placeholder branch; all entries are wired directly.
- `src/farmbench/tools/registry/advanced-systems.ts` — removed dead placeholder registration block and its unused type/data.
- `src/farmbench/tools/input-schema-fallbacks.json` — removed stale `get_pesticide_storage` key; added real argument keys for `terminate_intercrop`.
- `src/farmbench/tools/README.md` — corrected the files that own `assign_task`, `configure_machine`, `pay_bonus`.
- `src/farmbench/engine/profit-opportunities.ts` — the government-program lever now states that rates are uncalibrated and pay nothing this season.
- `src/farmbench/tools/livestock/registry-livestock-bees-actions.ts` — bee watering now returns a copied state instead of mutating in place.
- `src/farmbench/tools/livestock/registry-livestock.ts` — broken-water-system rejection now includes a hint that `manage_livestock` `waterAction: 'repair'` can self-resolve.
- `src/farmbench/tools/registry/storage.ts` — unknown `manage_storage` actions are rejected explicitly instead of silently falling through to `estimate`.
- `tests/unit/tools/season-manifest.test.ts` — fixture updated with the required `schemaVersion`/`generatedAt` fields (a stale test that had been failing).

### F2 (partial) — Grain sale path

- `src/farmbench/runner/scripted.ts` — the driver now dries a wet harvest lot (`manage_storage` `dry_batch`) and sells it with `sell_spot({ ..., scheduleHaul: true })` in the evening. Previously every harvested lot was rejected/undelivered and crop revenue was **$0** in all three reference seeds.
- Verified: all three seeds now book crop revenue and report `soldCropLots: 1`, `rejectedCropLots: 0`.
- `docs/reference/scripted-year-baseline.json` regenerated; `bun run reference:check` passes.

## Remaining work (F2 economics)

Profitability is still 1/3 seeds. Diagnosis from ledger/NAV instrumentation:

1. **Machinery NAV feedback loop.** Terminal machinery value for seed 1 is ~$29.8M vs ~$18.8M for seeds 2/3, while cash is *lower* for seed 1. The difference is almost entirely `utility_tractor_75` reaching condition 100 with a resale value of ~13.8M from an opening value of 1.8M. `resaleValueAtCondition` scales the current resale value by `newCondition / oldCondition`, so repairing from a low condition compounds value and repair quotes are based on the current (already inflated) resale value. This is the actual source of the "profitable" seed — an unpriced NAV mint, not farming income.
2. **Realized yields are far below the catalog ceiling** (~2–7 bu/ac measured vs 195 bu/ac `yield_ceiling` for `corn_early`), against ~$70k/yr of fixed household draw, rent, feed and interest. Even a working sale path yields under $1k of crop revenue.
3. A speculative repair-quote change was reverted because it did not address the engine-level path that drives the feedback loop; a correct fix needs a stable full-condition value basis on `MachineState`, plus recalibrated yield and fixed-cost bands.

Recommended sequence for a follow-up change: (a) add a full-condition value basis to machines and price both resale and repairs from it; (b) recalibrate daily quality/population factors so a well-managed field approaches the catalog yield ceiling; (c) rebalance household draw/rent; (d) only then add a profitability floor to `scripts/check-reference-year.ts`.

## Verification performed

- `bun run types` — clean.
- New/related suites: livestock cash (3), livestock husbandry/breeding (40), provider loop (62), tools (131), golden (5) — all pass.
- `bun run reference:check`, `api:check`, `unused-exports`, `cycles`, `arch`, `orphans` — pass.
- `lat check` (CLI) — passes after test-spec and prose updates.
- `bun run check` still fails at the repository's pre-existing `lint` step (42 `noConsole` errors in `scripts/` under the installed Biome version); the full test suite also has pre-existing environment failures (security audit dependency drift, missing `CHANGELOG.md`, archive/manifest fixtures). These were present before this work and are outside the operational scope.
