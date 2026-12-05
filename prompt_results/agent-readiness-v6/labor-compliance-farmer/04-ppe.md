# 83 / Stage 4 — PPE

Public tool: `buy_ppe` (`tools/registry/compliance.ts:871-897`, `M/A/E`;
`ppeId`/`ppe_id`, `quantity` default 1). Engine: `buyPPE`
(`engine/labour-compliance.ts:466-538`), `PPE_PROFILES` (`:132-159`, six
lines: respirator .5/4500c, gloves .8/1200c, goggles .85/900c, hearing
.9/1500c, applicator_respirator .35/6500c, cut_gloves .6/2800c).

## Evidence matrix

| Gate | Trace | Evidence | Verdict |
|---|---|---|---|
| Integer quantity | `buyPPE` rejects non-safe-integer or <1 → `VALIDATION_ERROR` (`:483-489`); handler passes `numberArg` through | source-verified | Pass |
| Stock cap | `stock.length >= MAX_PPE_LINES (12)` rejects **before** merge check (`:492-494`) — topping up an existing line at 12 lines is also refused | source-verified | Partial — Low (part of F3) |
| Cash posting | Funds check, then `equipment` debit / `cash` credit, cash ledger-synced (`:496-516,524-527`) | source-verified | Pass |
| Hazard factor | `ppeHazardFactor` (`:173-184`): `min` over profiles with `usablePPEQuantity>0`; `usable = min(quantity, max(1, employedHeads))` (`:167-170`) | source-verified | **Partial — F3** |
| Worker injury caller | `rollInjury` (`engine/labor-system.ts:235-292`) uses `ppeStatus(state).factor` in both `ergonomicInjuryRate` and `safetyIncidentRate` (`engine/safety-system.ts:7-18`, factor clamped ≥0.2) | source-verified | Pass (live) |
| Owner injury caller | `rollOwnerInjury` (`labor-system.ts:389-434`) multiplies by `ppeHazardFactor(state)` (`:411`) | source-verified | Pass (live) |
| Machinery caller | Breakdown hazards multiplied by `ppeHazardFactor` (`engine/machinery-system.ts:438-439`) — PPE also reduces breakdown odds (cross-effect, disclosed) | source-verified | Pass (live) |
| Spray gate | `sprayPPEStocked` (applicator_respirator ≥1 usable, `:193-200`) gates spray binding per its doc-comment/callers in field-work | source-verified (helper+comment) | Pass |

## F3 — quantity is presence-only (Medium)

One usable unit of the best stocked profile gives the **entire crew** (and
the owner) the full factor: 1 respirator for 100 hands ≡ 100 respirators;
units beyond headcount are pure waste, and stock never depletes. `buyPPE`
computes `usefulQuantity` (`:520`) but the tool handler discards it (result
data is `{costCents}` only, `compliance.ts:892`), so the agent cannot see
the waste. The prompt's question — "whether stock quantity has any effect
beyond presence" — answer: **no** (0 vs ≥1 usable unit only).

## Stage verdict: Partial

PPE purchase, cash, and measurable injury-roll reduction are live for both
worker and owner paths; quantity economics are cosmetic.
