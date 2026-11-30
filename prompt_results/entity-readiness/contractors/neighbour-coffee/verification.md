# Verification — neighbour coffee (re-run 3)

## Method

Source-first re-audit of the single `neighbour_coffee` free source. Design intent from non-test `lat.md/*.md` plus root `README.md`/`CHANGELOG.md`; reality re-derived by direct reads of current `src/` following `TOOL_REGISTRY` → schema export → availability → dispatcher → handler → engine mutation → observation → ledger/scoring → invariants. No `bun test`, full check chain, live provider, or fixed-seed dispatcher probe was run.

## Evidence legend

- **source-verified** — direct read of current symbol and line.
- **source-derived** — arithmetic/control-flow consequence of source, not executed.
- **committed-artifact** — dated file; not proof of today's behavior.
- **historical** — prior-report pointer only.
- **runtime-probed** — fixed-seed dispatcher probe. None run.

## Claim verification results

| Claim | Source symbol / citation | Evidence class | Result |
|---|---|---|---|
| Published profile 0.55 / 0.08 / 0¢ / 1-day / 0.25h | `info-network.ts#PUBLISHED_ADVICE_SOURCES:55-63` | source-verified | Confirmed |
| Zero cash passes gate at any cash | `info-advice.ts:409` | source-verified | Confirmed — NC-02 |
| Owner-hours charged with 16h cap | `info-advice.ts:419-429,577-600`; `market-advice.ts#chargeAdviceHours:153` | source-verified | Confirmed — NC-02 |
| Lag 1 from state | `info-subscriptions.ts#advisedLagDays:183-197` | source-verified | Confirmed |
| Seeded bounded noisy observation with 0.15 floor | `info-network.ts#adviceObservation:337-376`, `#MIN_ADVICE_ERROR_BAND_MULTIPLIER:296` | source-verified | Confirmed — NC-04 |
| `sellsRecommendation:false` published | `info-network.ts:62`; `info-advice.ts:646` | source-verified | Confirmed |
| Price signal stages and settles with 100 bps cap | `info-advice.ts:564-575`; `finance-system.ts:146`; `market-advice.ts:68,438-455`; `markets-tool-sell-spot.ts:568-575` | source-verified | Confirmed — NC-01 |
| `AdviceRead` persisted; observation discloses state | `info-advice.ts:531-543,642-657` | source-verified | Confirmed |
| No standing write (neutral) | no standing write in advice path | source-verified | Confirmed |
| Idempotency/Night/persisted signal/negative-cash/band floor | `info-advice.ts:402,409`; `finance-system.ts:146`; `info-network.ts:296` | source-verified | Confirmed fixed |

## Changes from prior audit

- **No regressions found** on the current tree; all four findings re-confirmed.
- **Previously resolved items** (idempotency, Night delivery, persisted signal, negative-cash gate, band floor) re-verified as fixed.
- **Runtime not re-probed**; no claim of a successful dispatcher path or profitability.

## Runtime and economics

No dispatcher probe was authorized or run. The 0.25 owner-hour charge and 100 bps price cap are state-derived; a fixed-seed NAV A/B net of owner-hours is required to establish economic viability, which remains **Not verifiable**.

## Renewal verification

Renewal on 2026-11-30 used direct reads of current `src/farmbench` for every cited symbol: `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE`, `src/farmbench/engine/info-sensors.ts#publishedSensorNoiseMultiplier`. The post-remediation notes in the prompt were used as leads; each cited symbol was confirmed present in the named source file. No live model provider, fixed-seed public dispatcher probe, `bun test` run or full check chain was executed; all claims are **source-verified** or **committed-artifact** only. Verdict after renewal: **Partially functional** — NC-01/NC-02/NC-03 (100 bps cap, owner-hour charge, unverifiable economics) remain Medium.
