# Stage 1: Identity and published profile

Re-audited against current `src/` (re-run 3). Persona: seed 1 (source reasoning only), ruleset `standard`, 365-day / 1,460-tick horizon. Evidence: source-verified; no runtime probe.

## Complete trace

| Element | Current source state |
|---|---|
| Public tool / action | `get_advice(source=extension_bulletin)`; topic `price` is a market topic. |
| Exported schema | `info-advice.ts#infoAdviceToolEntries:232` registers `get_advice` once; aliases `source`/`sourceId`/`source_id` (:273). |
| Registration / availability | Spread once into `registry.ts#TOOL_REGISTRY:579`; `#TOOL_BY_NAME:636` rejects duplicates. |
| Handler / dispatcher | `adviceSource('extension_bulletin')` resolves profile (`info-network.ts:65-73,137-145`). |
| Engine mutation | Provisional observation; staged price signal only for `topic=price`. |
| Scheduler / Night caller | `finance-system.ts:146` delivers staged signal. |
| Persisted state / invariants | `adviceReads`, `adviceRequestKeys` persist. |
| Observation / alert | `get_advice` returns id, kind, accuracy 0.78, bias 0.02, lag 3, ownerHours 0.25, costCents 0 (:617-657). |
| Ledger / NAV settlement | 0¢ cash; owner-hours charged. |
| Exact source symbols | `info-network.ts#PUBLISHED_ADVICE_SOURCES#adviceSource`; `info-advice.ts#infoAdviceToolEntries`. |

## Stage-specific reality

`PUBLISHED_ADVICE_SOURCES` loads `extension_bulletin` with exactly 0.78 accuracy, 0.02 bias, 0¢ fee, 3-day lag, 0.25 owner-hours and `sellsRecommendation:false`. `adviceSource` resolves it and `get_advice` publishes id/kind/accuracy/bias/lag/owner-hours from state. It is distinct from the other sources (`kind:'extension'`).

## Evidence matrix

| Claim | Source symbol / citation | Evidence class | Gate result |
|---|---|---|---|
| Profile loaded and published | `info-network.ts:65-73`; `info-advice.ts:617-657` | source-verified | full |
| Resolved by id | `info-network.ts#adviceSource:137` | source-verified | full |

## Gate assessment

| Exposed | Reachable | Executed | Effective | Observable | Settled | Repeatable |
|---|---|---|---|---|---|---|
| full | full | full | full | full | full | full |

## Findings

- None at this stage.

## Stage verdict

Identity and profile are fully published from state.

Legend: **source-verified** = direct read of current `src/`; **runtime-probed** = none.

## Renewal (current source, 2026-11-30)

Renewed against current `src/farmbench` on 2026-11-30: this stage is **partially functional** in current source. EB-01/EB-02/EB-03 (100 bps price-signal cap, owner-hour charge, unverifiable economics) remain Medium. Post-remediation context: Idempotency/Night delivery/persisted signal, zero-cost negative-cash blocking and hidden-truth bands resolved. Current authoritative symbols: `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE`, `src/farmbench/engine/info-sensors.ts#publishedSensorNoiseMultiplier`. Evidence class: **source-verified** (symbol existence and wiring read directly); no runtime provider or full suite was run. See `findings-and-fixes.md` for the ranked open/resolved set.
