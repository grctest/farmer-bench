# 07 — Profit

Compare prompt, late, compost, renderer, buried, and neglected disposal
through charges, disease, standing, cash, and NAV.

Evidence class: **source-verified** for all prices and formulas. **Not
runtime-probed**; no fixed-seed 365-day run was executed, so no persona
profitability claim is made. This is a source-arithmetic comparison, not a
measured economic result.

## Charge ladder (per carcass / per herd unless stated)

| Path | Immediate charge | Late fine | Night charge | Standing | Disease | Source |
|---|---|---|---|---|---|---|
| Prompt `husbandry_task` render | 2 500 (care spec) + 5 000 (render) = **7 500** (+ crew wage) | 0 | 0 | 0 | 0 | `animal-care.ts` dispose branch; `care.ts#CARE_TASK_SPECS` |
| Prompt `husbandry_task` compost | 2 500 + 1 500 = **4 000** (needs bedding ≤30 d) | 0 | 0 | 0 | 0 | same |
| Prompt `manage_predation` render | **1 800** | 0 | 0 | 0 | 0 | `predation.ts#DISPOSAL_METHODS` |
| Prompt `manage_predation` compost | **400** | 0 | 0 | 0 | 0 | same |
| Prompt `manage_predation` bury | **600** | 0 | 0 | 0 | 0 | same |
| Late `husbandry_task` render | 7 500 + **15 000** = 22 500, `-2` health | included | 0 (clock cleared) | 0 | 0 | `LATE_DISPOSAL_FINE_CENTS` |
| Late `manage_predation` render | **1 800** | **none** | 0 | 0 | 0 | `chooseDisposalMethod` has no late check |
| Neglected (1 night late) | 0 | — | 2 250 (`1 500 × 1.5`) | `-12` | 3% chance enteric | `disposalCompoundCharge` |
| Neglected (3 nights late) | 0 | — | 5 063 | `-36` (3 × 12) | 9% | same |
| Neglected (7 nights late) | 0 | — | 25 629 | `-84` | 21% | same |
| Neglected (9+ nights late) | 0 | — | 30 000 (cap) / night | −12 / night | 25% cap | same |
| Waste inspection hit (`dead_stock` sampled) | 22 000 `chargeWasteDuty` + spill liability duplication | — | — | message only (not applied) | — | `waste-system.ts` |
| Deadstock sale refusal | **0 revenue** until dead rows cleared (`husbandry_task` only) | — | — | — | — | `livestock-sale-gate.ts` |

## Source-derived ordering

1. **Cheapest compliant disposal:** `manage_predation` compost (400) < bury
   (600) < render (1 800) < `husbandry_task` compost (4 000) < `husbandry_task`
   render (7 500). The `manage_predation` path also has weaker enforcement
   (no late fine).
2. **Neglect dominates by a wide margin:** the first stale night (2 250) already
   exceeds the `manage_predation` render fee (1 800), and the standing loss
   accumulates each night. There is no path where neglect is cheaper than
   prompt disposal under the published table.
3. **Un-disposed stock blocks revenue:** with `livestockDetail = individual`
   (`realism_v1` default), dead rows block live sale until a `husbandry_task`
   disposal is recorded; `manage_predation action=dispose` alone does not clear
   the block (F4), so a "cheap" predation-path disposal can cost a second
   disposal fee or a stalled sale.
4. **The two free-risk effects distort the comparison:** setting the standing
   method (`chooseDisposalMethod`, 0 c with no carcass) permanently lowers
   predation probability by up to 15% and lowers the disease multiplier when
   hygiene is above neutral (F5). That makes the "method choice" partly a
   one-off setting rather than a per-carcass decision.
5. **Cross-supplier fees:** an `advanceWasteNightTick` inspection can charge
   22 000 for `dead_stock` in addition to the compounding charge, and the
   automation inspection can charge the full spill liability again (F3).

## Technical support vs economic result

- **Technical support:** partially functional. The disposal loop is live in
  source (registered, phase-gated, executed, persisted, settled, invariant-checked).
- **Economic result:** **not verifiable** from source. The charge ladder is
  internally consistent in sign (prompt < late < neglected), but no fixed-seed
  365-day run was executed; persona profitability is not established.

## Risks to the persona's edge

- A 365-day manager will record feed/water daily; after ~20 care records the
  `dispose` record is evicted (F1), which re-prices already-disposed stock as
  neglected from that point on. In a season, this can dominate the disposal
  budget.
- Any carcass backlog is under-priced because of F2 (`Math.max`), so the
  apparent economics of "wait" may look better than the real obligation is.
- The `waste` seam's absence means an untouched farm gets no inspection and no
  duty fees; a manager who never calls `collect_waste` avoids the entire waste
  compliance cost by accident (F12).
