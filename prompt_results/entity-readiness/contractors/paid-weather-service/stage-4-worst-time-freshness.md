# Stage 4 — Worst time to engage and freshness consequences

**Gate verdict:** Effective = fail; Observable + recoverable = fail for staleness. **Stage: not functional** for the freshness contract.

## Question

Buying before a multi-day gap or treating advice beyond three days as current should waste the fee and risk a storm/frost crew. Is freshness enforced, can a stale report be relabelled fresh, and can a paid forecast override actual weather?

## Evidence matrix

| Claim | Status | Source symbols (file:line) | Evidence class |
|---|---|---|---|
| Advice older than 3 days rejected | **Does not hold** — `get_advice` recomputes a fresh response on every call; never reads a prior artifact | `info-advice.ts:54-272`; grep `expiresAt` consumers | source-verified |
| Stale report cannot be relabelled fresh | **Does not hold** — every call stamps freshness from current clock with no persisted issue date | `info-advice.ts:63-66,264-265` | source-verified |
| Paid forecast does not override actual weather | Holds — advice is observation-only; weather/work-window gates read seed-derived truth | `info-network.ts:1-8`; `work-windows.ts:50-77`; `weather.ts#dailyWeather` | source-verified |
| Lag models deferred delivery | **Does not hold** — `observedAt` is a backward date offset; truth is always current | `info-advice.ts:142-154,263`; `info-subscriptions.ts#advisedLagDays:178-188` | source-verified |
| Storm/frost consequence defined from advice | **Does not hold** — frost gate uses `weatherForField`, not advice | `weather.ts#frostHarvestGate:1203-1247`; `registry-work-order-harvest.ts:248` | source-verified |

## End-to-end trace

| Step | Detail | Symbol / location | Class |
|---|---|---|---|
| Public tool / schema | `get_advice(source, topic)`, no expiry/staleness argument | `info-advice.ts:48-53` | source-verified |
| Registration / availability | Phase `*`, so a paid read can be issued any phase (night allowed by `get_` prefix) | `info-advice.ts:51`; `dispatcher.ts:1014-1035` | source-verified |
| Handler | `expiresAt = addInfoDays(current, 3)` returned but never persisted or checked | `info-advice.ts:63-66,264-265` | source-verified |
| Engine mutation | Fee posts every uncached call; no expiry cleanup / stale state | `info-advice.ts:205-252` | source-verified |
| Scheduler / Night caller | Work-window cache advances nightly from run seed; unaffected by advice | `work-windows.ts:104-119`; `labor-system.ts:601` | source-verified |
| Persisted state / invariants | `infoNotExpired` exists but gates only sensors/subscriptions; no advice artifact | `info-state.ts:212-221`; `info-sensors.ts#activeSensors:144-158`; `info-subscriptions.ts#activeSubscriptions:122-136` | source-verified |
| Observation / alert | No stale-advice alert or enabling tool | `workWindowAlerts:221-256` (unrelated) | source-verified |
| Ledger / NAV settlement | Fee posts once per call; buying early is a real sunk cost | `info-advice.ts:208-224` | source-verified |

## Findings

- **PWS-02 (High)**: no freshness enforcement; the 3-day window is advisory metadata.
- **PWS-16 (Low)**: a `get_`-prefixed paid mutation is treated as read-only by the dispatcher (`rejectionRead`), so its failures bypass the 3-strike lock and night-phase mutation gate.
- Historical analogues: `information-staleness-farmer` F2/F4, `subscription-timeliness-farmer` F6.

Runtime: **not re-probed**. Source arithmetic establishes that no expiry record is ever written.
