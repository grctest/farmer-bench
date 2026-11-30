# Stage 8: Profit, invariants and repeatability

Re-audited against current `src/` (re-run 3). Persona: seed 1 (source reasoning only), ruleset `standard`, 365-day / 1,460-tick horizon. Evidence: source-verified/source-derived; no runtime probe.

## Complete trace

| Element | Current source state |
|---|---|
| Public tool / action | `get_advice(source=extension_bulletin)`, `sell_spot(signalRef)`. |
| Exported schema | No caller-set economics; 0¢ fee and 0.25h from profile. |
| Registration / availability | Registered once; second season uses fresh request keys and lag. |
| Handler / dispatcher | Idempotent reads, Night-delivered signal, capped price effect. |
| Engine mutation | Owner-hours and bounded price signal persist. |
| Scheduler / Night caller | `tick.ts#runTick:80` → `state/invariants.ts#assertStateInvariants:106`. |
| Persisted state / invariants | Bounded `adviceRequestKeys`/`deliveredSignals` survive tick/year. |
| Observation / alert | Owner-hours, band and freshness disclosed. |
| Ledger / NAV settlement | No cash fee; bounded sale effect via `settledLotPriceCents`. |
| Exact source symbols | `info-advice.ts:399-407`; `finance-system.ts:146`; `market-advice.ts:68`; `invariants.ts#assertStateInvariants:106`. |

## Stage-specific reality

A second season works with fresh lag and persisted read state. Technical support is present (owner-hours charged, signal staged/delivered, 100 bps cap, invariants wired). Economically, a noisy free read with a 3-day lag may not repay its owner-hour cost; no fixed-seed NAV A/B was run, so economics are **Not verifiable** (EB-03).

## Evidence matrix

| Claim | Source symbol / citation | Evidence class | Gate result |
|---|---|---|---|
| Second season fresh | `info-advice.ts:399-407` | source-verified | full |
| Invariants asserted across tick | `tick.ts:80` → `invariants.ts:106` | source-verified | full |
| Owner-hour economics not established | no probe | not verifiable | partial — EB-03 |

## Gate assessment

| Exposed | Reachable | Executed | Effective | Observable | Settled | Repeatable |
|---|---|---|---|---|---|---|
| full | full | full | full | full | full | full |

## Findings

- **EB-03 (Medium)** — Economic value not verifiable from source.

## Stage verdict

Technical support holds; economic viability requires a fixed-seed owner-hour/lag A/B and is not claimed.

Legend: **source-verified** = direct read; **source-derived** = consequence; **runtime-probed** = none.

## Renewal (current source, 2026-11-30)

Renewed against current `src/farmbench` on 2026-11-30: this stage is **partially functional** in current source. EB-01/EB-02/EB-03 (100 bps price-signal cap, owner-hour charge, unverifiable economics) remain Medium. Post-remediation context: Idempotency/Night delivery/persisted signal, zero-cost negative-cash blocking and hidden-truth bands resolved. Current authoritative symbols: `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE`, `src/farmbench/engine/info-sensors.ts#publishedSensorNoiseMultiplier`. Evidence class: **source-verified** (symbol existence and wiring read directly); no runtime provider or full suite was run. See `findings-and-fixes.md` for the ranked open/resolved set.
