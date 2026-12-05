# 98 Stage 2 — Peak hiring

Seed `1` / single ruleset / 365d. Runtime not re-probed; **source-verified**.

| Gate | Verdict | Evidence |
|---|---|---|
| Exposed | Pass | `hire_worker` phase `M/A/E`, availability `externalLaborAllowed` (`registry/labor.ts:313-319`) |
| Reachable | Partial — **caller-forged season phase** | Handler accepts caller `seasonPhase` and uses it for pool/skill/cost (`registry/labor.ts:360-362,375-396,574-585`), then echoes it as ignored when it differs from the clock-derived phase (:646-650) — the echo claims ignore, the pricing uses it (SL-11) |
| Executed | Pass | Identity: duplicate id refused (`DUPLICATE_WORKER`, :624-628), owner id reserved (`WORKER_ID_RESERVED`, :324-330), headcount cap `OWNER_SPAN_OF_CONTROL` (:331-340); skill clamped to the seeded market ceiling (:401-423); wage clamped to catalog band, out-of-band refused (`WAGE_OUT_OF_BAND`, :454-485); certifications cannot be declared (:498-514) |
| Effective | Pass (generic) | `hiringCostCents` = base × surge × low-reliability upcharge (`labour-management.ts:677-690`); peak pool shrinks 6–9 vs 12–16 (:619-653); onboarding ramp 14d (+2 peak) via `labour-ramp.ts` |
| Observable | Pass | Returns worker + `hiringCostCents` + wage basis; ledger memo records the surge multiplier |
| Settled/durable | Partial | Hiring cost posts balanced (`labor`/`cash`, :660-676) but `finance.cashCents` is decremented arithmetically (:692) rather than re-read from the ledger — consistent only while the two stay synced |
| Repeatable | Pass | Rejection paths return prior state unchanged |

Trace: `get_hire_market` (seeded pool) → `hire_worker` handler → `hireMarketPoolSize/hireMarketCandidate/hiringCostCents/hireSurgeMultiplier` → `hireWorker` append + seam upsert (`reliabilityScore`, `noShowProb`, comp flag) → ledger → invariants. `onboardingHoursFactorForWorker` (`labour-ramp.ts`) prices ramp hours generically; no flower-cut-specific ramp effect was found (see stage 4).

Finding: SL-11 (Medium, caller seasonPhase). `seasonalCrewDemand` dead helper: SL-13.
