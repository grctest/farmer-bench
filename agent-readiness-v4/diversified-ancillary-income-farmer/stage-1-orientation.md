# Stage 1 — Orientation

**Current state: works.**

`get_enterprise_status`, `get_non_crop_insurance`, `get_upcoming_obligations`, `get_nav_breakdown` and `get_profit_levers` are public reads; the diversified tool group is registered with usable fallback schemas (`src/farmbench/tools/registry/diversification.ts`), and `INSURANCE_REQUIRED` names `enroll_non_crop_policy` (`src/farmbench/engine/diversified-enterprises.ts:238-243`). `get_profit_levers` lists agritourism/energy/digester (`src/farmbench/engine/profit-opportunities.ts:181-195`).

**Gap (DA-9).** Those levers get relevance `diversifiedActive ? 25 : 0` (`profit-opportunities.ts:612-615`), and `diversifiedActive` is false until the seam already exists (`:537`), so they never appear in the fresh four-item observation slice. A text-only agent must call `get_profit_levers` directly to find the tree. Source-verified, runtime not re-probed.
