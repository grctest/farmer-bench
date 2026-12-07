# Regulator stages 6-7: observation/alerts and failure modes

## Stage 6 - Observation and alerts

| Item | Evidence | Class |
| --- | --- | --- |
| `regulatorStandingView` returns id, score, band, filings, openViolations, nextEnablingTool | `src/farmbench/engine/reputation.ts:461` | source-verified |
| Published on the observation path | `src/farmbench/engine/observe-views.ts:4121` | source-verified |
| Included in `buildObservation` tail | `src/farmbench/engine/observe.ts:3427` | source-verified |
| `get_reputation` per-counterparty read | `src/farmbench/tools/registry/community.ts:449` | source-verified |
| Inspection fine notice `INSPECTION_FINE` | `src/farmbench/engine/finance/compliance-night.ts:100` | source-verified |
| Compliance penalty notice `COMPLIANCE_PENALTY` | `src/farmbench/engine/compliance.ts:436` | source-verified |

Verdict: **fully functional** with a low-severity caveat: `nextEnablingTool` is `'file_report'` whenever any open violation exists and `'get_reputation'` otherwise (`src/farmbench/engine/reputation.ts:478`). Both are defensible but coarse (REG-01).

## Stage 7 - Failure modes and recovery

| Failure | Behaviour | Evidence | Class |
| --- | --- | --- | --- |
| Missing counterparty key | `getCounterpartyReputation` falls back to neutral record | `src/farmbench/engine/reputation.ts:144` | source-verified |
| Out-of-range standing | `clampScore` bounds to 0..100 | `src/farmbench/engine/reputation.ts:494` | source-verified |
| Caller-forged band | no tool accepts a band; computed from persisted score | `src/farmbench/engine/reputation.ts:99` | source-verified |
| Duplicate same-day violation | suppressed by `violationMarks` | `src/farmbench/engine/reputation.ts:218` | source-verified |
| Non-finite delta / empty id | `TypeError` / `RangeError` | `src/farmbench/engine/reputation.ts:212` | source-verified |
| Invariant breach | throws `reputation for <id> is invalid` | `src/farmbench/engine/state/invariants-community.ts:225` | source-verified |

There is no "blocked sale on low standing" specific to the regulator; a blacklisted buyer is blocked by `buyerStandingBlock` (`src/farmbench/engine/buyer-standing.ts:148`), and regulator standing can push a buyer toward that band via the blended score. Rejection is specific (`BUYER_SUSPENDED`) and non-destructive (returns state unchanged). Verdict: **fully functional**.
