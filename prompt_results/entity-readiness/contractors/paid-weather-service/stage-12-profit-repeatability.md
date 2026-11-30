# Stage 12: Profit and repeatability

Re-audited against current `src/` (re-run 3). Persona: seed 1 (source reasoning only), ruleset `standard`, 365-day / 1,460-tick horizon. Evidence: source-verified/source-derived; no runtime probe.

## Complete trace

| Element | Current source state |
|---|---|
| Public tool / action | `get_advice`, subscription tool. |
| Exported schema | No caller-set economics. |
| Registration / availability | Registered once; second subscription period works with fresh advice and new freshness clock. |
| Handler / dispatcher | New `requestKey`/`expiresAt` each day; fidelity chain from current sensors/subscriptions. |
| Engine mutation | Fee and read persist; frost gate consumes fresh advice. |
| Scheduler / Night caller | `finance-system.ts:146` for market topics. |
| Persisted state / invariants | Bounded advice state survives ticks. |
| Observation / alert | Fee and free alternatives disclosed. |
| Ledger / NAV settlement | Fee posts per fresh visit/subscription. |
| Exact source symbols | `info-advice.ts:399-407,530`; `info-subscriptions.ts:46-58`. |

## Stage-specific reality

A second subscription period works with fresh advice and a new freshness clock. Economically, reconciling the 2,000¢ subscription against an avoided weather loss across all three sources requires a fixed-seed A/B, which was not run. The chain tightens a published band rather than changing physical risk (PW-04), and storm/heat advice has no defined economic consequence (PW-01), so value cannot be inferred from a scripted reference or one seed.

## Evidence matrix

| Claim | Source symbol / citation | Evidence class | Gate result |
|---|---|---|---|
| Second period fresh | `info-advice.ts:399-407,530` | source-verified | full |
| Fee state-derived | `info-network.ts:129`; `info-subscriptions.ts:46-58` | source-verified | full |
| Profitability not established | no probe | not verifiable | not claimed |

## Gate assessment

| Exposed | Reachable | Executed | Effective | Observable | Settled | Repeatable |
|---|---|---|---|---|---|---|
| full | full | full | partial | full | full | full |

## Findings

- **PW-01 / PW-04** — Advisory-only topics and band-tightening limit economic value; economics **Not verifiable**.

## Stage verdict

Technical repeatability holds; economic viability needs a fixed-seed avoided-loss A/B and is not claimed.

Legend: **source-verified** = direct read; **source-derived** = consequence; **runtime-probed** = none.

## Renewal (current source, 2026-11-30)

Renewed against current `src/farmbench` on 2026-11-30: this stage is **partially functional** in current source. Storm/heat topics remain ungated (PW-01 residual); weather reads still create no delivered signal (PW-02). Post-remediation context: PW-01 partly — `water-operations.ts#frostHarvestGateForField` is the exported frost/maturity gate. Current authoritative symbols: `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE`, `src/farmbench/engine/weather.ts#dailyWeather`, `src/farmbench/engine/water-operations.ts#frostHarvestGateForField`. Evidence class: **source-verified** (symbol existence and wiring read directly); no runtime provider or full suite was run. See `findings-and-fixes.md` for the ranked open/resolved set.
