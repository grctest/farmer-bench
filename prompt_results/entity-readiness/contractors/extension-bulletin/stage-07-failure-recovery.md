# Stage 7: Failure modes and recovery

Re-audited against current `src/` (re-run 3). Persona: seed 1 (source reasoning only), ruleset `standard`, 365-day / 1,460-tick horizon. Evidence: source-verified; no runtime probe.

## Complete trace

| Element | Current source state |
|---|---|
| Public tool / action | `get_advice` with unknown source, duplicate, exhausted hours, stale read id. |
| Exported schema | Closed source/topic enum; unknown source resolved via `UNKNOWN_ID`/available list (:388-391). |
| Registration / availability | Registered once; guards precede any state change. |
| Handler / dispatcher | `UNKNOWN_ID` (:388-391), `DUPLICATE_ADVICE_REQUEST` (:402-407), `NO_OPERATOR` (:419-429), `STALE_ADVICE` (:291), `INSUFFICIENT_FUNDS` (:409). |
| Engine mutation | Rejected paths return unchanged state. |
| Scheduler / Night caller | No pending signal staged on rejection. |
| Persisted state / invariants | No request-key entry added on rejection. |
| Observation / alert | Specific codes with data (workedHoursToday, requestKey, available sources). |
| Ledger / NAV settlement | No charge on failure; no refund or mint path. |
| Exact source symbols | `info-advice.ts:291,388-391,402-429`; `tool-codes.ts` codes. |

## Stage-specific reality

An unknown source id returns `UNKNOWN_ID` with the available list; caller-forged accuracy is not admitted by the closed schema; a negative owner-hour charge cannot be produced because hours come from the fixed profile; a duplicate read returns `DUPLICATE_ADVICE_REQUEST` before any charge; a stale-lag action returns `STALE_ADVICE`. Each rejection is specific, non-destructive and recoverable.

## Evidence matrix

| Claim | Source symbol / citation | Evidence class | Gate result |
|---|---|---|---|
| Unknown source specific recovery | `info-advice.ts:388-391` | source-verified | full |
| Duplicate/forgery/no-hours guards | `info-advice.ts:402-429`; closed schema | source-verified | full |
| Stale action rejected | `info-advice.ts:291` | source-verified | full |

## Gate assessment

| Exposed | Reachable | Executed | Effective | Observable | Settled | Repeatable |
|---|---|---|---|---|---|---|
| full | full | full | full | full | full | full |

## Findings

- None at this stage.

## Stage verdict

All enumerated failure modes are specific, non-destructive and recoverable.

Legend: **source-verified** = direct read of current `src/`; **runtime-probed** = none.

## Renewal (current source, 2026-11-30)

Renewed against current `src/farmbench` on 2026-11-30: this stage is **partially functional** in current source. EB-01/EB-02/EB-03 (100 bps price-signal cap, owner-hour charge, unverifiable economics) remain Medium. Post-remediation context: Idempotency/Night delivery/persisted signal, zero-cost negative-cash blocking and hidden-truth bands resolved. Current authoritative symbols: `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE`, `src/farmbench/engine/info-sensors.ts#publishedSensorNoiseMultiplier`. Evidence class: **source-verified** (symbol existence and wiring read directly); no runtime provider or full suite was run. See `findings-and-fixes.md` for the ranked open/resolved set.
