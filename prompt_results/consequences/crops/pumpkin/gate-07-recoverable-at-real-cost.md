# Gate 7 — Recoverable at real cost (pumpkin)

Verdict: **Pass (source-derived; not re-probed).**

- Replant: paid and only on a failed stand (`replantTriggered`/`replantEconomics`, `src/farmbench/engine/timing-curves.ts`; guard `src/farmbench/tools/registry-work-order-planting.ts:793`).
- Re-hand-pick / sort / re-cool: public storage and harvest actions; each rewrites persisted lot quality but cannot erase prior chilling/frost history.
- Feed/compost diversion: refused or expired lots use the shared disposal fallback (zero sale value, priced removal).
- Bloom spray mitigation: label checks (`applySprayLabelChecks`, `src/farmbench/tools/work-order-label-checks.ts`) and hive-aware timing.
- No action restores full value for free; `postharvestProduceGrade` caps grade by persisted loss.

Evidence: source-verified.
