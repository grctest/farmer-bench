# Stage 8 — Evidence and settlement (fixed seed)

Probes confirm generation/delivery and expose the trust-signal and flag-effect gaps. [runtime-probed]

- `seededBriefingRumours('1',0,10,8)` → 7 deterministic items; `[0]` confidence `0.01` vs band `RUMOUR_RELIABILITY.price = 0.45`. [runtime-probed]
- `knowledgeFlagReduction('resistance_management_workshop') = 0.15`, `adjustedRiskRate(1,['grain_rescue_training']) = 0.75`. [runtime-probed]
- Live-caller evidence for the flag effect: `info-events.ts:50-79` (persist) → `info-advice.ts:452` (fidelity) → `info-network.ts:482-487` (observation). [source-verified]
- Full 365-day dispatcher run not executed (Bun absent, no live provider authorized); pure-function probes are sufficient because the disputed fields are deterministic mappings. [source-verified]

Verdict: trust signal is observable but not cleanly weighable; flag effect is observable but advice-only.
