# Parasitic wasp release (`parasitic_wasp`) - individual-entity readiness audit

Prompt: `prompts/plan-prompt/beneficial-03-parasitic-wasp.md`
Evidence base: **source-only**; no runtime probe (not authorised). Ruleset `realism_v1`, 365-day horizon, no seed simulated.

## Overall verdict

**Fully functional technically; economic result not established.**

`BENEFICIAL_PROFILES.parasitic_wasp = { targetPestIds: ['corn_rootworm'], efficacy: 0.4, costCentsPerAcre: 2600, persistenceDays: 25 }` (`src/farmbench/engine/beneficials.ts`). At 0.4 it is the strongest of the four profiles, so its suppression floor is exactly `max(0.4, 1-0.4) = 0.6`.

## Stage matrix

| # | Stage | Verdict | Evidence |
|---|---|---|---|
| 1 | Profile and price | Fully functional | profile row; cost consumed at release |
| 2 | Release action and cap | Fully functional | 6-active cap, optional `beneficial:parasitic_wasp` lot, cash charge, ledger posting |
| 3 | Suppression math and live seam | Fully functional | `beneficialSuppression` = 0.6 for this release; reaches agronomy/field pest quality |
| 4 | Pest interaction | Fully functional | corn_rootworm target gated by crop compatibility |
| 5 | Expiry and repeatability | Fully functional | 25-day window, winter kill, strongest-release floor |
| 6 | Observation and alerts | Fully functional | active releases disclosed with targets and days remaining |
| 7 | Failure modes | Fully functional | specific non-destructive codes |
| 8 | Profit and invariants | Not established | 2,600c/acre vs saved rootworm yield needs a run |

## Findings

No material finding. Note PW-N1: a 0.4-efficacy release yields 0.6 suppression, the highest single-release value available; because suppression uses the strongest release, adding another beneficial cannot improve on it while it is active.

Method: [verification.md](verification.md).
