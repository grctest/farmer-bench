# Stage 3 — Published discount helpers

Design intent: `moistureDiscountCents` should reach a real sale or be labelled advisory.

Current source: defined at `engine/harvest.ts:193-218`. Live callers: `moistureSettlementPreview` (`harvest.ts:702`), observation (`observe-views.ts:645,670`) and a logistics preview (`logistics.ts:1759,1983`). No settlement caller exists. Cash wet-grain dockage instead comes from `buyer.moistureDiscountCentsPerPoint` (`elevator.ts:495,604`) and `elevatorDryingFeeCents` (`:185`). The public `observability.ts:1776-1777` note now states this explicitly.

Verdict: **advisory, now disclosed.** Prior High finding resolved by disclosure; residual F14-01b is Low and recommends renaming the helper output to `previewOnlyMoistureDockageCents` in observation and documenting it in `lat.md/enterprise-economics.md`. [source-verified]
