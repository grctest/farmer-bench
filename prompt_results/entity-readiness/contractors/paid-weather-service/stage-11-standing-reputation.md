# Stage 11: Standing and reputation

Re-audited against current `src/` (re-run 3). Persona: seed 1 (source reasoning only), ruleset `standard`, 365-day / 1,460-tick horizon. Evidence: source-verified; no runtime probe.

## Complete trace

| Element | Current source state |
|---|---|
| Public tool / action | `get_advice`, subscription tool. |
| Exported schema | No standing argument on weather tools. |
| Registration / availability | Registered once; no standing write in weather path. |
| Handler / dispatcher | Advice description states standing-neutrality (:270); no `COUNTERPARTY`/`counterpartyKind` write found. |
| Engine mutation | None on standing. |
| Scheduler / Night caller | None. |
| Persisted state / invariants | Standing unchanged. |
| Observation / alert | No paid-service reputation bonus returned. |
| Ledger / NAV settlement | No standing-derived fee discount. |
| Exact source symbols | `info-advice.ts:270`; `reputation.ts#COUNTERPARTY`. |

## Stage-specific reality

Subscribing does not move any standing or reputation band — the relationship is **standing-neutral**, explicitly flagged. Free alternatives do not silently carry a paid-service reputation bonus; they are separate sources with their own profiles. No claimed effect lacks a caller because none is claimed.

## Evidence matrix

| Claim | Source symbol / citation | Evidence class | Gate result |
|---|---|---|---|
| Standing-neutral subscription | no standing write; `info-advice.ts:270` | source-verified | full (disclosed) |
| No free-source reputation bonus | distinct source profiles | source-verified | full |

## Gate assessment

| Exposed | Reachable | Executed | Effective | Observable | Settled | Repeatable |
|---|---|---|---|---|---|---|
| full | full | full | full | full | full | full |

## Findings

- None; standing-neutrality disclosed explicitly.

## Stage verdict

Weather-service standing effects are absent and disclosed; no reputation bonus is minted.

Legend: **source-verified** = direct read of current `src/`; **runtime-probed** = none.

## Renewal (current source, 2026-11-30)

Renewed against current `src/farmbench` on 2026-11-30: this stage is **partially functional** in current source. Storm/heat topics remain ungated (PW-01 residual); weather reads still create no delivered signal (PW-02). Post-remediation context: PW-01 partly — `water-operations.ts#frostHarvestGateForField` is the exported frost/maturity gate. Current authoritative symbols: `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE`, `src/farmbench/engine/weather.ts#dailyWeather`, `src/farmbench/engine/water-operations.ts#frostHarvestGateForField`. Evidence class: **source-verified** (symbol existence and wiring read directly); no runtime provider or full suite was run. See `findings-and-fixes.md` for the ranked open/resolved set.
