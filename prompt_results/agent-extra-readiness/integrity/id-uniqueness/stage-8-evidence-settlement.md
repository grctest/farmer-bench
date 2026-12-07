# Stage 8 — Evidence and settlement

Does a fixed-seed 365-day year with a sell/re-buy pivot show no collisions, or
are recycled ids recorded at settlement?

## Evidence matrix

| Check | Result | Evidence |
| --- | --- | --- |
| Historical V3 `length + 1` collision | Reported in prompt as fixed for core pivots | high-water allocators (Stage 4) |
| Same-tick notice collision | Fixed | `uniqueNoticeId` suffix + stable id |
| Cross-pivot recycled id in extended collection | Possible | F-ID-01 |
| Runtime 365-day pivot probe | **Not performed** | no probe authorized |

## Per-stage trace

- **Tool/schema:** full surface.
- **Registration/availability:** standard ruleset.
- **Handler:** sell/buy tools.
- **Engine mutation:** collections shrink/grow.
- **Scheduler/Night caller:** Night settlement.
- **Persisted state/invariants:** hub each validated tick.
- **Observation/alert:** duplicate error if swept.
- **Ledger/NAV:** sale/purchase postings.
- **Source symbol:** `core/ids.ts`, `engine/state/invariants.ts`.
- **Evidence class:** source-verified; **runtime not re-probed**.

## What works

Core pivot entities are protected by high-water allocation and the hub sweep.

## What is broken or missing

No runtime evidence was produced, and the extended-collection gap remains
(F-ID-01).

## How to fix

Run the authorized harness with seed 42 (or `--seed 1`), sell and re-buy
livestock and machines, snapshot id sets at each validated tick, call
`assertStateInvariants`, and report any recycled id. Add extended collections to
the sweep first (F-ID-01).
