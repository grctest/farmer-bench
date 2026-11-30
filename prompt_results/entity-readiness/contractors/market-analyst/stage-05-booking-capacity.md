# Stage 5: Booking, lead time and capacity

Re-audited against current `src/` (re-run 3). Persona: seed 1 (source reasoning only), ruleset `standard`, 365-day / 1,460-tick horizon. Evidence: source-verified; no runtime probe.

## Complete trace

| Element | Current source state |
|---|---|
| Public tool / action | `get_advice` with `source`/`topic`. |
| Exported schema | `requestKey` built from source/topic/day, deduped. |
| Registration / availability | Registered once; no analyst-capacity tool. |
| Handler / dispatcher | `adviceRequestKey`/dedupe check returns `DUPLICATE_ADVICE_REQUEST` before charging (:399-407). |
| Engine mutation | `adviceOwnerHoursToday` + 0.25 hours charged via `chargeAdviceHours` (:577-600); 16-hour cap returns `NO_OPERATOR` (:419-429). |
| Scheduler / Night caller | `finance-system.ts:146` delivers after lag. |
| Persisted state / invariants | `adviceRequestKeys` bounded by `MAX_PENDING_ADVICE=24`. |
| Observation / alert | Duplicate/no-operator codes with data. |
| Ledger / NAV settlement | Fee charged once per distinct request; no double-charge. |
| Exact source symbols | `info-advice.ts:399-407,419-429,577-600`; `market-advice.ts#MAX_PENDING_ADVICE:56`. |

## Stage-specific reality

Requests are idempotent by day/topic, the 1-day lag is an integer advanced on `runTick`, and no invented capacity limits access. Duplicate requests cannot double-charge the 50,000¢ fee, and 0.25 owner-hours are actually deducted with a 16-hour/day guard.

## Evidence matrix

| Claim | Source symbol / citation | Evidence class | Gate result |
|---|---|---|---|
| Idempotent by day/topic | `info-advice.ts:399-407` | source-verified | full |
| Owner-hours charged | `info-advice.ts:577-600`; `market-advice.ts#chargeAdviceHours:153` | source-verified | full |
| No capacity gate | absence in handler | source-verified | full |

## Gate assessment

| Exposed | Reachable | Executed | Effective | Observable | Settled | Repeatable |
|---|---|---|---|---|---|---|
| full | full | full | full | full | full | full |

## Findings

- None at this stage.

## Stage verdict

Booking is idempotent, hour-charged and capacity-free.

Legend: **source-verified** = direct read of current `src/`; **runtime-probed** = none.

## Renewal (current source, 2026-11-30)

Renewed against current `src/farmbench` on 2026-11-30: this stage is **partially functional** in current source. MA-01 (basis/HTA/options/supply-shock/buyer-reputation advice cannot change settlement) remains High. Post-remediation context: Missing `sourceId` alias, rejection codes and the zero-cost cash gate resolved in `info-advice.ts` / `tool-codes.ts`. Current authoritative symbols: `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE`, `src/farmbench/engine/market-system.ts#depositFuturesMargin`, `src/farmbench/engine/market-system.ts#FUTURES_MARGIN_ENABLING_TOOL`. Evidence class: **source-verified** (symbol existence and wiring read directly); no runtime provider or full suite was run. See `findings-and-fixes.md` for the ranked open/resolved set.
