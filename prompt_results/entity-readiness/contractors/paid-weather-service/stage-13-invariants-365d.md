# Stage 13 — Invariants, guard paths and 365-day durability

**Gate verdict:** Settled + durable = pass; Repeatable = fail for the weather-service loop; guard paths partial. **Stage: partially functional** (engine durability holds; the service loop cannot be exercised meaningfully).

## Question

Does `assertStateInvariants` hold after subscription/advice/work decision/`runTick` and across the year boundary, do stale/insufficient-cash/wrong-phase/duplicate paths fail safely, and can a fixed-seed 365-day run using the service reach terminal state without harness faults or money minting?

## Evidence matrix

| Claim | Status | Source symbols (file:line) | Evidence class |
|---|---|---|---|
| Invariants hold after paid calls | Structurally holds — cash recomputed from ledger on every posting; hub checks ledger==finance cash | `info-advice.ts:230-233`; `info-common.ts:76-79`; `invariants.ts#assertStateInvariants:89,698-709`; `tick.ts:102-104` | source-verified |
| Advice-state validity across a tick / year boundary | Partial — only `subscriptions` shape and `lastForecast` date validated; no advice artifact exists | `invariants-sensing-marketing-water.ts:556-573` | source-verified |
| Stale path fails safely | **Does not hold** — no stale path | `info-advice.ts` (no check) | source-verified |
| Insufficient cash / duplicate / wrong phase fail safely | Holds — pre-debit guards return original state | `info-advice.ts:119-141`; `info-economy.ts:436-465`; `dispatcher.ts:1014-1035` | source-verified |
| 365-day run reaches terminal state without harness fault | **Not re-probed** (no dispatcher run); no paid-service call exists in shipped drivers | `runner/scripted.ts` (grep: no advice/subscribe) | not re-probed |
| No money minting from this entity | Holds — both postings are balanced debits to professional_fees and credits to cash | `ledger.ts:143-159`; `info-advice.ts:208-224`; `info-common.ts:61-72` | source-verified |
| Year-boundary subscription continuity | Holds — absolute-day arithmetic | `info-state.ts#addInfoDays:195-205,#infoNotExpired:212-221` | source-verified |

## End-to-end trace

| Step | Detail | Symbol / location | Class |
|---|---|---|---|
| Public tool / schema | `subscribe`, `get_advice`; guard codes are registered result codes | `tool-codes.ts` (`ALREADY_ACTIVE`, `INSUFFICIENT_FUNDS`, `UNKNOWN_ID`, `NO_OPERATOR`) | source-verified |
| Registration / availability | No duplicate names; single registry assertion at construction | `registry.ts:432-441` | source-verified |
| Handler | Rejections return unchanged `state`; success posts balanced ledger | `info-advice.ts:107-141,205-252` | source-verified |
| Engine mutation | No advice seam with validity obligations; only counters/records | `info-advice.ts:245-250` | source-verified |
| Scheduler / Night caller | `runTick` validates every tick; night systems do not read advice | `tick.ts:80-105`; `finance-system.ts` | source-verified |
| Persisted state / invariants | Persisted reads re-run invariants; subscription records bounded 32 | `persistence/persisted-json.ts#parsePersistedState`; `invariants-sensing-marketing-water.ts:560-572` | source-verified |
| Observation / alert | No stale/freshness alert; rejection codes actionable | `info-advice.ts:110,123-126`; `workWindowAlerts` unrelated | source-verified |
| Ledger / NAV settlement | Balanced postings; NAV via cash; no second path | `ledger.ts:132-191`; `scoring.ts:508` | source-verified |

## Findings

- **PWS-02 (High)**: no stale path to fail safely.
- **PWS-14 (Low)**: `lastForecast*` fields validated but never produced.
- **PWS-12 (Medium)**: no fixed-seed season or lens proves terminal-state durability *while using this service*.
- No money-mint or invariant-crash finding: those negative expectations hold from source.

Runtime: **not re-probed**; no `bun test`, no full check chain, no dispatcher probe. A 365-day run with this provider is therefore **not claimed**.
