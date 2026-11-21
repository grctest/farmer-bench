# Stage 3 — PPE

Intended behavior: buying protective equipment stocks the farm, and that stock measurably lowers both worker and owner injury rolls at Night. The design doc states this explicitly (`lat.md/compliance-trade.md#Employment compliance and PPE`: "bought PPE measurably changes Night injury outcomes") and `lat.md/environmental-systems.md#Worker safety`.

## What works now

- **`buy_ppe` is exposed, reachable and functional.** Registered at `src/farmbench/tools/registry/compliance.ts:740-762` (`phase: 'M/A/E'`). It calls `buyPPE` (`src/farmbench/engine/labour-compliance.ts:267-332`), which validates the id/quantity, checks cash, posts an `equipment`/`cash` ledger entry, and stores a bounded `PPEStock` line on `extendedSystems.labourCompliance.ppe`. Seed-1 probe: `buy_ppe({ppeId:'respirator', quantity:2})` returned `OK {"costCents":9000}`.
- **A published PPE catalog with hazard discounts.** `PPE_PROFILES` gives respirator 0.5, gloves 0.8, goggles 0.85, hearing 0.9 (`src/farmbench/engine/labour-compliance.ts:95-109`). `ppeHazardFactor` returns the minimum factor across positive-quantity stock, or 1 when none (`:112-123`). Seed-1 probe: after buying the respirator, `get_labour_compliance_status` reported `ppeHazardFactor: 0.5`.
- **The discount reaches the worker Night injury roll.** `rollInjury` receives `ppeHazardFactor(state)` and multiplies it into `safetyIncidentRate(...)` (`src/farmbench/engine/labor-system.ts:682-692`; rate composition at `src/farmbench/engine/safety-system.ts:6-17`). The dispatcher also treats bought PPE as "guarded work" for owner-exposure attribution (`src/farmbench/runner/dispatcher.ts:180-183`).
- **The discount reaches the owner Night injury roll.** `ownerInjuryProbability(...) * exposure.multiplier * ppeHazardFactor(state)` is capped at 0.5 and rolled on the isolated `labor` stream (`src/farmbench/engine/labor-system.ts:299-321`). So PPE protects both the crew and the farmer, as promised.
- **PPE is observable and bounded.** `get_labour_compliance_status` reports stock and factor (`src/farmbench/tools/registry/compliance.ts:767-783`); `MAX_PPE_LINES = 12` bounds the seam (`src/farmbench/engine/labour-compliance.ts:80`); `assertLabourComplianceState` validates it (referenced from `lat.md/invariants#Foundation and extra`).

## What is broken or missing now

- **PPE does not reach the repetitive-strain path.** The ergonomic-strain draw in `rollInjury` (`src/farmbench/engine/labor-system.ts:109-123`) is evaluated before and independently of `ppeFactor`, which only multiplies the traumatic-injury rate at `:126`. A worker on repetitive work beyond `ERGONOMIC_HOURS_THRESHOLD = 6` gets no PPE protection against strain, despite `lat.md/environmental-systems.md#Worker safety` claiming PPE lowers both injury rolls generally. Finding **WSP-4**.
- **PPE is not part of `get_safety_status`.** The agent must call a second tool (`get_labour_compliance_status`) to see whether stock exists (`src/farmbench/tools/registry/observe.ts:1155-1178`). **WSP-3.**
- **There is no per-worker PPE allocation.** `ppeHazardFactor` is a single farm-wide minimum (`src/farmbench/engine/labour-compliance.ts:112-123`); buying one respirator protects every hand and the owner equally. This is a modeling simplification, not a wiring defect, but it means a "stock PPE for the crew" strategy has no crew-size scaling. Info-level.
- **No PPE appear in profit opportunities.** `visibleProfitOpportunities` / `get_profit_levers` contain no safety entry (grep for `buy_ppe` in `src/farmbench/engine/profit-opportunities.ts` returned nothing), so the agent gets no prompt-level nudge that cheap PPE is a risk-reducing spend. **WSP-7.**

## Exact fixes

- Multiply the ergonomic draw threshold by `ppeFactor` (and the certified multiplier) inside `rollInjury` so both hazard paths honor protection (`src/farmbench/engine/labor-system.ts:109-123`).
- Surface `ppeHazardFactor` and stock in `get_safety_status` (`src/farmbench/tools/registry/observe.ts:1155-1178`) so one read yields the whole safety picture.
- If desired, add a `buy_ppe` opportunity with `cost`/`benefit` text to the profit-opportunity catalog so the spend is discoverable without prior knowledge (`src/farmbench/engine/profit-opportunities.ts`).

**Stage verdict:** exposed, reachable, functional; PPE cash purchase and worker/owner traumatic-injury settlement are real. Partial coverage of the strain path and fragmented observability remain. See WSP-3, WSP-4, WSP-7.
