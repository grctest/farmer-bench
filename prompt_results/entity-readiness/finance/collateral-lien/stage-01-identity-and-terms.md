# Stage 01 — Identity and terms

Verify covenant/lien constants are state-derived and exposed by `get_lender_status`. Evidence class: **source-verified** (direct current-source read on 2026-11-28); runtime behavior **not re-probed**.

## Evidence matrix

| Aspect | Current source symbol | Evidence | Status |
|---|---|---|---|
| Constants | lender.ts:66,80,88 `LENDER_COVENANTS`, thresholds, `COVENANT_CHECK_DAY=306`; :983 `GUARANTEE_FEE_BPS=150` | source-verified | published |
| Read tool | finance.ts `get_lender_status` (file package, standing band, limit) | source-verified | live |
| State fields | recent commit added `pledgedCollateralIds`, `payoffReadyIds`, `releasedLienIds`, `enforcementActive`, `nextCovenantCheckDay` | source-verified | state-derived |
| WhatIf | finance.ts:1087-1097 caller rating/guarantee/baseRate under `whatIf`; top-level `rateBps` at :1186 | source-verified | LIEN-02 |

## End-to-end trace

- **Exposed**: single `get_lender_status` entry
- **Reachable**: finance domain
- **Executed**: reads persisted applications/score
- **Effective**: most fields state-derived; top-level rateBps caller-influenced (LIEN-02)
- **Observable**: enforcement and collateral ids now disclosed
- **Settled / durable**: read-only
- **Repeatable**: stable

## Verdict

Partially functional. Finding: LIEN-02 (Low, open).
