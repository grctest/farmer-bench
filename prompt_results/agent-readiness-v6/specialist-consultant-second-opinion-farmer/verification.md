# Verification - specialist-consultant second-opinion farmer

## Recorded inputs

Seed `111`, ruleset `realism_v1`, opening `standard`, horizon 365 days, individual livestock detail. No dispatcher run, provider call, `bun test` or check chain was run: runtime behavior is **not re-probed**.

## Symbols confirmed in current source

| Symbol | Location |
|---|---|
| `SPECIALISTS`, `MAX_CONSULTATIONS` 24, `MAX_CONSULTS_PER_SPECIALIST` 6, `MIN_BRIEF_CHARS` 12, `STALE_ADVICE_DAYS` 90 | `src/farmbench/engine/consultation.ts:36,97,103,105,107` |
| `requestConsultation` | `src/farmbench/engine/consultation.ts:367` |
| `advanceConsultationNight` (Night caller) | `src/farmbench/engine/consultation.ts:593`; `src/farmbench/engine/finance-system.ts:184` |
| `resolveSecondOpinion`, `SECOND_OPINION_TOPICS` | `src/farmbench/engine/consultation.ts:1084,1068` |
| `unionRepLabourBlock` | `src/farmbench/engine/consultation.ts:1293`; consumed at `src/farmbench/tools/registry/labor-payroll.ts:51` |
| `contractReviewBlock` | `src/farmbench/engine/consultation.ts:1355`; consumed at `markets.ts:181,765,1002` and `market-channels.ts:502` |
| `ConsultDeliverableKind` | `src/farmbench/engine/consultation.ts:195` |
| `consultationToolEntries` | `src/farmbench/tools/registry/consultation.ts:37` |

## What the source establishes

- Fees, lags, accuracy and caps are table-driven and bounded; replies resolve on the Night pass with a 90-day freshness window.
- Both gates are live in at least one handler, but the contract gate is absent from `sell_spot` and `settle_elevator`.

## What the source cannot establish

- Whether a 365-day run turns consultation spend into a better NAV outcome.
- Exact economic value of the union-rep or contract-review gates on a fixed seed.
