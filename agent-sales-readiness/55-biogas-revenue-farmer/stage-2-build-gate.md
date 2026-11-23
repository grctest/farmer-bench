# Stage 2 — Build gate

The agent needs `build_digester` to refuse construction until the herd is large enough and power is available, and to accept a real capital charge when both hold. The herd gate is genuine and returns an actionable `SCALE_NOT_MET` rejection, and a successful build posts a real ledger entry and structure. The power gate is a live check in code but is effectively inert on a default farm because `powerAvailable` treats an absent power seam as supplied power.

## What works

- `buildDigester` (`src/farmbench/engine/diversified-enterprises.ts:660-746`) sums `state.livestock` head at `:664` and rejects below `DIGESTER_MIN_HEAD = 100` (`:167`, gate `:665-679`) with `code: 'SCALE_NOT_MET'`, `requiredHead`, `currentHead`, a `navDeltaCents` estimate and `enablingTool: 'buy_livestock'` (`:666-678`). `tests/unit/engine/p1-enterprise-arbitration.test.ts:123-129` asserts exactly this code and enabling tool.
- `powerAvailable(state)` is checked at `:680-690`; during a reported outage with no usable generator it returns `PRECONDITION_FAILED` with `reason: 'power_unavailable'`, `enablingTool: 'buy_automation'` and `secondaryEnablingTool: 'refuel_generator'`. The outage seam is real: `reportGridOutage` (`src/farmbench/engine/power-system.ts:60-88`) and event-driven `reportStormGridOutage` (`:161-171`) write it, `advancePowerNight` burns fuel (`:108-133`), and all three enabling tools are registered (`buy_automation` at `src/farmbench/tools/registry/operations.ts:612`; `refuel_generator` and `report_grid_outage` also present in the tool registry). [[lat.md/land-water#Farm utilities]]
- Duplicate builds are rejected with `ALREADY_BUILT` (`:692-694`) and insufficient cash with `INSUFFICIENT_FUNDS` (`:695-698`).
- A successful build is a real mutation: `postLedgerEntry` moves 6,000,000 cents from cash to equipment (`:699-702`), `finance.cashCents` is recomputed from the ledger (`:716-719`), a `DIGESTER-<year>-1` structure is appended with `capacity: head` and `resaleValueCents = capital * DIVERSIFIED_RESALE_SHARE` (`:720-730`), and the digester record is stored on extended state (`:731-734`).
- The live caller chain is intact: `build_digester` tool handler (`src/farmbench/tools/registry/diversification.ts:145-168`) → `TOOL_REGISTRY` (`src/farmbench/tools/registry.ts:168`) → `invokeToolCore` (`src/farmbench/runner/dispatcher.ts:881,937,1308`) which commits `result.state` on `OK` at `:1368`. [[lat.md/tool-domains#Tool domains#Registry groups]]

## What is broken or missing for an AI agent

- **The power gate is a no-op without an outage.** `powerAvailable` returns `true` at `src/farmbench/engine/power-system.ts:54` when `extendedSystems?.power === undefined`, which is the opening state of a standard run. The gate therefore never blocks the normal biogas path; it fires only after `report_grid_outage` or a storm event. The test suite exercises the herd gate but never the power gate (`tests/unit/engine/diversified-enterprises.test.ts:73-99`, `p1-enterprise-arbitration.test.ts:115-132`).
- **No phase or work-order binding is involved.** The tool is a direct market-domain mutation (`phase: 'M/A/E'`, `diversification.ts:150`), so it bypasses the machinery/operator binding and `maybeActivateCropWorkOrder` path that crop actions use ([[lat.md/tool-domains#Tool domains#Work-order tools]]). This is consistent with "build as capital purchase", but the agent gets no capacity or scheduling feedback.
- **The gate's `navDeltaCents` is advisory and hard-coded.** `buildDigester:672-675` computes `400_000 + round(6_000_000 * 0.6) - 6_000_000` literally in the rejection rather than reading `DigesterState` constants, so it can drift from the real economics if those change.

## How to fix

- Call `powerAvailable(state)` from `buildObservation` and return an explicit boolean/reason so the agent can tell the gate will pass before spending a tool round; add a seeded test where `report_grid_outage` makes `build_digester` return `PRECONDITION_FAILED` and `buy_automation assetKind=generator_auto_transfer` clears it.
- Derive the rejection `navDeltaCents` from the same published constants used by the successful build (`DIGESTER_ANNUAL_REVENUE_CENTS`, `DIGESTER_CAPITAL_CENTS`, `DIVERSIFIED_RESALE_SHARE`) instead of inline literals.
- If a build should consume construction capacity, route it through a work order with `enablingTool`; otherwise document in [[lat.md/enterprise-economics]] that it is an immediate capital purchase.

## Evidence

Source-verified: `diversified-enterprises.ts:167,660-746`; `power-system.ts:52-57,60-88,108-133,161-171`; `diversification.ts:145-168`; `registry.ts:168`; `dispatcher.ts:881,937,1308,1368`; `operations.ts:612`; `tests/unit/engine/diversified-enterprises.test.ts:73-99`; `tests/unit/engine/p1-enterprise-arbitration.test.ts:115-132`. Fixed-seed probe ran but never invoked `build_digester`, so the rejection/acceptance paths are source- and unit-test-verified only.
