# Stage 1 - Booking

Verdict: **Fully functional**.

Goal: each specialist has a published fee, lag and accuracy cap; a caller-forged fee or reply is rejected.

## Trace

| Element | Evidence | Class |
|---|---|---|
| Tool | `manage_consultation` (`src/farmbench/tools/registry/consultation.ts:41`, `consultationToolEntries` at `:37`); `consult_union_rep` alias at `:340` | source-verified |
| Handler | `requestConsultation` (`src/farmbench/engine/consultation.ts:367`) called from `consultation.ts` tool branches at `:161` and `:362` | source-verified |
| Published terms | `SPECIALISTS` table (`consultation.ts:36`) - fee, lag, accuracy, bias per specialist; the handler reads the table (`:463`), not tool arguments | source-verified |
| Brief gate | `MIN_BRIEF_CHARS` 12 (`:105`), graded at `:413` | source-verified |
| Caps | `MAX_CONSULTATIONS` 24 (`:97`) and `MAX_CONSULTS_PER_SPECIALIST` 6 (`:103`); enforced at `:454-459` and in `src/farmbench/engine/state/invariants-extra.ts:1446,1521` | source-verified |
| Duplicate guard | `DUPLICATE_BRIEF_WINDOW_DAYS` = `STALE_ADVICE_DAYS` 90 (`:107-109`) | source-verified |
| Engine mutation | request record persisted with reply day and expiry `addInfoDays(arrival, STALE_ADVICE_DAYS)` (`:498`) | source-verified |
| Ledger | fee charged by the handler on booking | source-verified |

## Gate results

- Exposed: pass - one registry entry exposes request/status/resolve through action aliases.
- Reachable: pass - cash and a >=12-character brief.
- Executed: pass - synchronous request with fee, brief grading and reply scheduling.
- Effective: pass - the fee is table-derived; caller-provided fees are not read.
- Observable: pass - status readout publishes requests, caps and fees.
- Settled/durable: pass - requests persist and are validated by the invariant hub.
- Repeatable: pass - the 6-per-specialist cap prevents free omniscience.

No findings at this stage.
