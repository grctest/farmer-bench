# Stage 3 — Stocking and care

Stage verdict: **Fully functional by source**.

## Scope

`stock_fish_pond`, `manage_fish_pond`; positive integer fingerlings, per-acre cap, one-time stocking, health/water and recovery.

## Evidence matrix

| Gate | Evidence in current source | Class |
|---|---|---|
| Exposed | `stock_fish_pond`, `manage_fish_pond`; positive integer fingerlings, per-acre cap, one-time stocking, health/water and recovery. | source-verified |
| Reachable | `stock_fish_pond` (order 150), `manage_fish_pond` (order 152.6), both livestock M/A/E. | source-verified |
| Executed | Registered once; failures forward engine `enablingTool` values (`build_fish_pond`, `borrow_operating_line`). | source-verified |
| Effective | `stockFishPond` enforces safe-integer positive fingerlings, `MAX_FINGERLINGS_PER_ACRE`, season, cash, one-time stamp and ledger; `careForFishPond` records health/ration and buffers nightly mortality. | source-verified |
| Observable/recoverable | Status tool exposes stocked count, health, ration and days remaining. | source-verified |
| Settled/durable | Stocking debits `livestock`, credits `cash` once; care costs post once. | source-verified |
| Repeatable/economical | Stock a positive integer at or below the per-acre cap, then care within three days; assert health and survival buffers. / Restock a stocked pond or exceed the cap with insufficient cash; assert `ALREADY_STOCKED`/`FINGERLING_CAP_EXCEEDED`/`INSUFFICIENT_FUNDS` with no ledger change. | source-verified |

## Complete trace

- **Public tool / action and schema:** `stock_fish_pond`, `manage_fish_pond`; positive integer fingerlings, per-acre cap, one-time stocking, health/water and recovery.
- **Registration and availability predicate:** `stock_fish_pond` (order 150), `manage_fish_pond` (order 152.6), both livestock M/A/E.
- **Handler:** Registered once; failures forward engine `enablingTool` values (`build_fish_pond`, `borrow_operating_line`).
- **Engine mutation:** `stockFishPond` enforces safe-integer positive fingerlings, `MAX_FINGERLINGS_PER_ACRE`, season, cash, one-time stamp and ledger; `careForFishPond` records health/ration and buffers nightly mortality.
- **Scheduler / Night caller:** Night growth reads `lastCareDay` within 3 days and ration plan; no tool tick bypass.
- **Persisted state and invariants:** Pond fingerlings, health and care stamps persist and pass `assertExpansionState`.
- **Observation / alert:** Status tool exposes stocked count, health, ration and days remaining.
- **Ledger / NAV / settlement:** Stocking debits `livestock`, credits `cash` once; care costs post once.

Exact source symbols: src/farmbench/engine/animal-enterprises.ts#stockFishPond; src/farmbench/engine/animal-enterprises.ts#careForFishPond; src/farmbench/engine/animal-enterprises.ts#fishPondStatus.

## Positive path

Stock a positive integer at or below the per-acre cap, then care within three days; assert health and survival buffers.

## Negative / guard path

Restock a stocked pond or exceed the cap with insufficient cash; assert `ALREADY_STOCKED`/`FINGERLING_CAP_EXCEEDED`/`INSUFFICIENT_FUNDS` with no ledger change.

## Findings raised in this stage

none. See `findings-and-fixes.md` for the ranked fix and proposed regression scenarios.

## Evidence caveat

Source-only audit. No dispatcher call, `bun test`, CLI run or live provider was executed; runtime behavior is **not re-probed**. Persona parameters: --seed 1 (persona parameter recorded; dispatcher run NOT executed); ruleset standard; livestock detail herd; opening scenario default/base opening state; horizon 365 days (1460 ticks).
