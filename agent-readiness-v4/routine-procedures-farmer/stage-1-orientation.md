# Stage 1 — Orientation (v4, seed 1)

**Still-open (F5).** `get_herd_status` (`src/farmbench/tools/registry/foundation.ts:185-274`) publishes health, condition, `procedures`-adjacent care, colostrum, minerals, withdrawal, and reserve fields — but no `procedures` projection. The procedure records live on `herd.procedures` and are only visible through a raw `manage_livestock inspect` dump. No `get_routine_procedure_status` tool was found in the livestock tool registry, and the primary observation `allAlerts` (`src/farmbench/engine/observe-views.ts:1757-1784`) has no procedure-due, skill-gap, or complication-follow-up alert.

**Acquisition is now reachable (F1 FIXED).** `buy_livestock adult:true` on `beef_cow_calf` returned `OK` in the probe and the next phase advance did not throw; the negative-birth-year crash is gone (`src/farmbench/engine/livestock-cohorts.ts#purchaseBirthDate:843-852`). This matters here because layers cannot be dehorned/castrated/hoof-trimmed/dental-checked — the agent must buy other species first.

**Agent impact.** The agent can acquire the right herds, but cannot see what procedure is due or who is skilled enough without a raw dump. Source-verified; F1 probe-confirmed, F5 source-verified, runtime not re-probed.
