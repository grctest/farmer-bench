# 3. State mutation — a real cash/debt movement behind the delta

**Verdict: PASS (runtime-probed).**

## Contract / docs

`lat.md/finance.md#Night settlement` — money movement is double-entry and settled through the ledger; `lat.md/tools.md#Dispatcher sessions` — a handler returns a replacement state the dispatcher commits after validation.

## Evidence

- **runtime-probed** — `seed=1`, `invokeTool(session,'borrow_operating_line',{amountCents:100000})` → code `OK`. Before/after `buildObservation` finance: cash `10000000 → 10100000`, debt `0 → 100000`, operating line unchanged, NAV unchanged. This is a genuine ledger-backed mutation, not a notice-only result.
- **source-verified** — the cash/debt fields read by `observationDelta` (`observe.ts:2798-2823`) are the same fields projected at `observe.ts:2560-2570`.

## What works

The action produces an observable cash-and-debt movement through the public dispatcher; the delta path has real state to report.

## What is broken / missing

This probe did not find a single tool that simultaneously emits a notice, changes a work-order count, and moves cash. Notice/work-order deltas were therefore verified structurally and with unchanged counts, not with a combined tri-state mutation.

## Fix

None for this stage; add a combined fixture in a regression test if the tri-state case matters.
