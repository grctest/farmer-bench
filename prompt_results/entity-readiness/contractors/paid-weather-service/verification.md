# Verification — paid weather service (re-run 3)

## Method

Source-first re-audit of the single `paid_weather_service` provider. Design intent from non-test `lat.md/*.md` plus root `README.md`/`CHANGELOG.md`; reality re-derived by direct reads of current `src/` following `TOOL_REGISTRY` → schema export → availability → dispatcher → handler → engine mutation → observation → ledger/scoring → invariants. No `bun test`, full check chain, live provider, or fixed-seed dispatcher probe was run.

## Evidence legend

- **source-verified** — direct read of current symbol and line.
- **source-derived** — arithmetic/control-flow consequence of source, not executed.
- **committed-artifact** — dated file; not proof of today's behavior.
- **historical** — prior-report pointer only.
- **runtime-probed** — fixed-seed dispatcher probe. None run.

## Claim verification results

| Claim | Source symbol / citation | Evidence class | Result |
|---|---|---|---|
| Paid/bulletin/coffee profiles match prompt | `info-network.ts:53-73,125-133` | source-verified | Confirmed |
| Weather truth grounded in real gates/weather | `info-advice.ts#weatherAdviceGround:102-151` | source-verified | Confirmed |
| Fresh paid frost read gates harvest work orders | `registry-work-orders.ts:442-466` (`FROST_RISK`, `activeAdviceReads`, `frostHarvestGate`) | source-verified | Confirmed — PW-01 partially resolved |
| Storm/heat advice does not gate work | work-order paths call `workWindowGate` directly (:420-436) | source-verified | Confirmed — PW-01 residual |
| Weather reads produce no delivered signal | `info-advice.ts:564-575,628-639` | source-verified | Confirmed — PW-02 open |
| 2,000¢ per visit vs 18,000¢ subscription | `info-network.ts:125-133`; `info-subscriptions.ts:46-58,164-175` | source-verified | Confirmed — PW-03 open |
| Fidelity chain tightens published band only | `info-advice.ts:462-524,184-209` | source-verified | Confirmed — PW-04 open |
| Free alternatives distinct and reachable | distinct `kind` values; `info-advice.ts:385-391` source list | source-verified | Confirmed |
| Idempotency, Night delivery, single-source fidelity | `info-advice.ts:402`; `finance-system.ts:146`; `info-subscriptions.ts:245-280` | source-verified | Confirmed fixed |

## Changes from prior audit

- **PW-01 downgraded High → Medium and partially resolved**: current source has a live harvest frost gate consuming fresh paid advice (`registry-work-orders.ts:442-466`); the ungated storm/heat topics remain as the residual finding.
- **No regressions** found in profile, fidelity, idempotency, subscription or settlement on the current tree.
- **PW-02/PW-03/PW-04 re-confirmed** against current source.

## Runtime and economics

No dispatcher probe was authorized or run. Fee magnitudes are state-derived; a fixed-seed season A/B comparing avoided weather loss across all three sources is required to establish economic viability, which remains **Not verifiable**.

## Renewal verification

Renewal on 2026-11-30 used direct reads of current `src/farmbench` for every cited symbol: `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE`, `src/farmbench/engine/weather.ts#dailyWeather`, `src/farmbench/engine/water-operations.ts#frostHarvestGateForField`. The post-remediation notes in the prompt were used as leads; each cited symbol was confirmed present in the named source file. No live model provider, fixed-seed public dispatcher probe, `bun test` run or full check chain was executed; all claims are **source-verified** or **committed-artifact** only. Verdict after renewal: **Partially functional** — Storm/heat topics remain ungated (PW-01 residual); weather reads still create no delivered signal (PW-02).
