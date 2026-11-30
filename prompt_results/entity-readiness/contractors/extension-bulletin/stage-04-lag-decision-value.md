# Stage 4: Lag and decision value

Re-audited against current `src/` (re-run 3). Persona: seed 1 (source reasoning only), ruleset `standard`, 365-day / 1,460-tick horizon. Evidence: source-verified/source-derived; no runtime probe.

## Complete trace

| Element | Current source state |
|---|---|
| Public tool / action | `get_advice(source=extension_bulletin,topic=price)`, `sell_spot(signalRef)`. |
| Exported schema | `dueAt`, `decisionUsableAt`, `provisionalLabelDay`, `signalRef` returned. |
| Registration / availability | Registered once; stale reads rejected. |
| Handler / dispatcher | `makePendingAdviceRequest` stages price signal (:564-575); `adviceReadId` staleness check (:291); lag 3 from source. |
| Engine mutation | `advanceAdviceNight` delivers at `dueAt` (`finance-system.ts:146`); `sell_spot` applies bounded multiplier. |
| Scheduler / Night caller | `finance-system.ts:146`. |
| Persisted state / invariants | `deliveredSignals` expire 3 days after `dueAt` (`market-advice.ts:60`). |
| Observation / alert | `decisionUsable:false` immediate, `provisional:true`, `dueAt` D+3 (:628-639). |
| Ledger / NAV settlement | Only a fresh price signal changes settled cash, within 100 bps. |
| Exact source symbols | `info-advice.ts:525-529,564-575`; `market-advice.ts#ADVICE_SALE_PRICE_CAP_BPS:68`. |

## Stage-specific reality

Advice read on day D is decision-usable only from D+3: the immediate observation is provisional and the staged signal arrives at `dueAt`. An agent acting on stale advice gets `STALE_ADVICE` rather than a different silent outcome; the capped multiplier bounds any price effect (EB-01). The 3-day lag is the tradeoff for the higher 0.78 accuracy versus the 1-day neighbour source.

## Evidence matrix

| Claim | Source symbol / citation | Evidence class | Gate result |
|---|---|---|---|
| D+3 usability, D observation provisional | `info-advice.ts:525-529,628-639` | source-verified | full |
| Stale action rejected | `info-advice.ts:291` | source-verified | full |
| Price effect capped at 100 bps | `market-advice.ts:68,438-455` | source-verified | full — EB-01 |

## Gate assessment

| Exposed | Reachable | Executed | Effective | Observable | Settled | Repeatable |
|---|---|---|---|---|---|---|
| full | full | full | full | full | full | full |

## Findings

- **EB-01 (Medium)** — Decision value exists but only inside the 100 bps cap.

## Stage verdict

Lag and decision value are real and bounded; stale advice cannot be used.

Legend: **source-verified** = direct read; **source-derived** = consequence; **runtime-probed** = none.

## Renewal (current source, 2026-11-30)

Renewed against current `src/farmbench` on 2026-11-30: this stage is **partially functional** in current source. EB-01/EB-02/EB-03 (100 bps price-signal cap, owner-hour charge, unverifiable economics) remain Medium. Post-remediation context: Idempotency/Night delivery/persisted signal, zero-cost negative-cash blocking and hidden-truth bands resolved. Current authoritative symbols: `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE`, `src/farmbench/engine/info-sensors.ts#publishedSensorNoiseMultiplier`. Evidence class: **source-verified** (symbol existence and wiring read directly); no runtime provider or full suite was run. See `findings-and-fixes.md` for the ranked open/resolved set.
