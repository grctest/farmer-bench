# Stage 8: Cancellation, penalties and failure modes — paid weather service

**Stage verdict: Fully functional.** Rejections are specific and non-destructive; no path charges while dropping the forecast.

Evidence classes: **source-verified** = direct read of current `src/` symbol; **committed-artifact** = dated repository artifact; **runtime-probed** = fixed-seed dispatcher probe (none were run); **historical** = prior-audit claim. All claims below are **source-verified** unless labelled otherwise.

## Evidence matrix

| Claim | Exact source symbol | Class | Result |
|---|---|---|---|
| Rejection codes | `src/farmbench/tools/registry/info-advice.ts:260-267,301-311,355-398` | source-verified | `STALE_ADVICE`, `INVALID_TOPIC`, `UNKNOWN_ID`, `DUPLICATE_ADVICE_REQUEST`, `INSUFFICIENT_FUNDS`, `NO_OPERATOR` |
| No charge on guard | `src/farmbench/tools/registry/info-advice.ts:351-398 vs 512-555` | source-verified | ledger posted only after all guards pass and a read is built |

## Complete end-to-end trace

- A subscription lapses by its own expiry (`info-subscriptions.ts:122-136`); no partial charge results.
- Invariants/settlement: `assertAdviceState` (`src/farmbench/engine/state/invariants-extra.ts:1191`) called by `assertStateInvariants` (`src/farmbench/engine/state/invariants.ts:174`) inside `runTick`; fee is in `postLedgerEntry` and flows to NAV via `scoreFarmRun`.

## Findings at this stage

No defect.

Persona record: ruleset `standard`; opening scenario `createRun` / `scripted_farm_year`; horizon 365 days / 1,460 ticks (winter wheat needs a 730-day horizon for its `year_offset=1` harvest). Seeds 1-3 are referenced only via the committed baseline artifact and are not proof of entity profitability. No fixed-seed dispatcher probe, `bun test`, check chain, or live model provider was run; runtime is **not re-probed**.
