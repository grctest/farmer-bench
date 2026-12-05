# 87 Stage 2 — Market timing (`hire_worker`)

Gate: **Partial** (source-verified). Seeded pool/surge/cash-guard are real; candidate binding is caller-defeatable in four ways.

## Evidence matrix

| Element | Finding | Evidence |
|---|---|---|
| Tool | `hire_worker`, labor, phase M/A/E, `available: externalLaborAllowed`, order 47, single entry | `labor.ts:310-731` |
| Pool | `hireMarketPoolSize(seed,phase,week)` 12-16 off-peak / 6-9 peak; `hireMarketCandidate` seeded skill/reliability/wageAsk (peak skews low) | `labour-management.ts:619-770` |
| Index binding | `marketIndex` **clamped** into [0,pool-1] — out-of-range silently hires edge candidate; no slot consumption (same index reusable every hire) | `labor.ts:380-396` |
| Skill binding | index + no skill ⇒ candidate skill. Index + declared skill ⇒ **declared skill wins uncapped by candidate** (band 0.3-2 only). No index + declared ⇒ capped to pool-max skill (echoed ignored) | ibid. 401-430 |
| Reliability/no-show | index + no reliability ⇒ candidate. Declared reliability (0.6-0.98) overrides candidate; `noShowProb` (0-0.4) fully caller-set independent of reliability | ibid. 517-552 |
| Wage | candidate ask is default only; caller wage within catalog band overrides (echoed ignored, `wageBasis:'caller'`) | ibid. 460-485 |
| Season phase | caller `seasonPhase` **used** for pool/surge/candidate (360-362) yet echoed in `ignoredArgs` when ≠ clock phase (647-650) | ibid. |
| Surge/cost | `hiringCostCents(phase,reliability)` $50 base × surge × low-reliability upcharge + urgency premium if owner unavailable; ledger labor/cash; cash pre-checked (`INSUFFICIENT_FUNDS`, state unchanged) | ibid. 571-608,660-693; `labour-management.ts:677-690` |
| Guards | headcount cap, reserved owner id, duplicate worker id, certs must be empty (exam-only), wage band fail-closed without catalog | ibid. 322-340,433-514,624-628 |

## Trace notes — H-02 confirmed and extended (High)
Prompt note: "declared reliability/no-show are caller-authored without a market ceiling." Source-verified, plus: (a) declared skill defeats candidate skill when index present; (b) `seasonPhase` override defeats peak scarcity/surge entirely (declare off-peak during harvest ⇒ bigger, better, cheaper pool); (c) pool slots never consumed; (d) index clamp hides bounds errors. The `ignoredArgs` echo for seasonPhase/skill suggests intended-ignore semantics the code does not implement.
→ H-02 (reliability/no-show/skill), H-04 (seasonPhase), H-05 (pool reuse + clamp).
All source-verified; runtime not re-probed.
