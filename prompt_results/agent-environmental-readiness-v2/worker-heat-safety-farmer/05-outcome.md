# Stage 5 — Outcome

A fixed-seed hot season produces a worker incident and a cash delta; the owner-capability delta is **not** driven by the heat system. **Partial.** [source-verified]

- Incident → cash: rollInjury yields a `WorkerInjuryState` and a `WORKER_INJURY` notice (`src/farmbench/engine/labor-system.ts:939-969`), the Night snapshot prices `compClaims` into `compClaimsCents` and posts the debit (`labor-system.ts:1103-1240`); worker-capability loss is in `labour-management.ts:590-596,818-838`. [source-verified]
- Owner capability is a **separate cause-based path**: `owner-exposure.ts#appendOwnerExposure` / `ownerExposureHazard` feed `wellbeing-system.ts#ownerInjuryProbability`, and `owner-health.ts#isOwnerAvailableForWork` plus `blockedCapabilities` gate owner tools — `lat.md/community-welfare.md#Owner work capacity`. No caller of `heatInjuryFactor` exists in the owner-exposure chain (grep across `src/farmbench` finds heat callers only in `labor-system.ts` and `observe.ts`). [source-verified] [committed-artifact]
- Therefore a hot week alone changes worker injury counts and cash, but an owner-capability delta requires the owner to log hazardous exposure separately (F3). This is observable, not unwinnable — the lens should not claim a heat→owner causal link that the code does not implement.
- `README.md` publishes the scripted-year baseline as reproducibility evidence only, not an AI evaluation; no model provider was invoked for this audit. [committed-artifact]

Verdict: incident + cash confirmed; owner-capability coupling is the remaining seam.
