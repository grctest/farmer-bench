# Stage 4 — Delivery discipline — ration-and-FCR farmer

**Stage verdict: Fully functional by source.** Evidence: **source-verified**; runtime **not re-probed**.

## Evidence matrix

| Public tool / action | Registration | Handler → engine mutation | Guards | Evidence class |
|---|---|---|---|---|
| `manage_livestock action=feed` with integer kg from a real lot | `tools/livestock/registry-livestock.ts#feedLivestock` | `engine/livestock-reserves.ts#allocateSequentialShares/#hungerTierForShare/#thirstTierForShare` | `INSUFFICIENT_INVENTORY` on short lots; sorting waste and ration-switch penalty via `rationSwitchPenalty`; seven-day transition | source-verified |

## Complete trace

Sequential share allocation, hunger/thirst tiers, bunk-space intake discount, sorting waste, ration-switch penalties and duplicate-call safety are wired; a rejected or repeated feed call cannot debit the same lot twice. No stage-4 finding is open.

No findings raised in this stage. See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional — no still-open finding in `findings-and-fixes.md` maps to this stage. Current relevant symbols: `src/farmbench/engine/calibrated-livestock.ts#normalizeCalibratedSpeciesId`, `src/farmbench/engine/livestock-husbandry.ts#DISPOSAL_COMPOUND_DEADLINE_DAYS`, `src/farmbench/engine/livestock-sale-gate.ts#procedureAdjustedSaleCents`. Historical stage analysis above is retained; no runtime probe was run.
