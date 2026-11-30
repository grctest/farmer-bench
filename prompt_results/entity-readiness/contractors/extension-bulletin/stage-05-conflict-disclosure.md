# Stage 5: Conflict and disclosure

Re-audited against current `src/` (re-run 3). Persona: seed 1 (source reasoning only), ruleset `standard`, 365-day / 1,460-tick horizon. Evidence: source-verified; no runtime probe.

## Complete trace

| Element | Current source state |
|---|---|
| Public tool / action | `get_advice(source=extension_bulletin)` and other sources for comparison. |
| Exported schema | `conflictOfInterest` returned from state. |
| Registration / availability | Registered once; source list enumerates all sources (:385-391). |
| Handler / dispatcher | `conflictOfInterest: source.sellsRecommendation` (:646,352); bulletin profile `sellsRecommendation:false` (`info-network.ts:72`). |
| Engine mutation | None on conflict state. |
| Scheduler / Night caller | None. |
| Persisted state / invariants | Conflict flag is published profile data. |
| Observation / alert | Flag visible alongside paid sources' flags. |
| Ledger / NAV settlement | No standing or fee effect from conflict. |
| Exact source symbols | `info-network.ts:72`; `info-advice.ts:352,646,385-391`. |

## Stage-specific reality

`sellsRecommendation:false` is honoured — the bulletin is published as non-conflicted and the flag is returned alongside the paid advice sources, letting the agent compare. There is no hidden seller conflict in the free source path.

## Evidence matrix

| Claim | Source symbol / citation | Evidence class | Gate result |
|---|---|---|---|
| Non-conflict flag honoured | `info-network.ts:72`; `info-advice.ts:646` | source-verified | full |
| Published alongside paid sources | `info-advice.ts:385-391` | source-verified | full |

## Gate assessment

| Exposed | Reachable | Executed | Effective | Observable | Settled | Repeatable |
|---|---|---|---|---|---|---|
| full | full | full | full | full | full | full |

## Findings

- None at this stage.

## Stage verdict

Conflict status is honest and comparable across sources.

Legend: **source-verified** = direct read of current `src/`; **runtime-probed** = none.

## Renewal (current source, 2026-11-30)

Renewed against current `src/farmbench` on 2026-11-30: this stage is **partially functional** in current source. EB-01/EB-02/EB-03 (100 bps price-signal cap, owner-hour charge, unverifiable economics) remain Medium. Post-remediation context: Idempotency/Night delivery/persisted signal, zero-cost negative-cash blocking and hidden-truth bands resolved. Current authoritative symbols: `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE`, `src/farmbench/engine/info-sensors.ts#publishedSensorNoiseMultiplier`. Evidence class: **source-verified** (symbol existence and wiring read directly); no runtime provider or full suite was run. See `findings-and-fixes.md` for the ranked open/resolved set.
