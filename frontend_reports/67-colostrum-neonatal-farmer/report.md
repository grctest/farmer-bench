# The colostrum-and-neonatal farmer

## Verdict
Playable with manual fallback: Manual can give colostrum, balance minerals, assist births and assess copper risk, but Guided has none of these neonatal actions and no calving-window or newborn card exists.

## Player loop
1. Read due births, calving dates, dystocia risk, newborns, colostrum reserve/window and mineral deficiencies.
2. Feed colostrum inside the two-day window; track litres, calves, fed and missed counts.
3. Correct mineral deficiencies with the right product, respecting copper-toxicity withdrawal.
4. Assist difficult births; then watch newborn survival through weaning and sale eligibility.
5. Compare timely, missed, poisoned and unassisted births through surviving head, treatment cost, cash and NAV.

## Required actions
- Orientation: `get_herd_status`, `get_observation`.
- Colostrum: `give_colostrum`, `manage_livestock action=colostrum`.
- Minerals and copper: `manage_livestock action=minerals`, `assess_copper_risk`.
- Birth: `manage_livestock action=parturition` (assist).
- Settlement: `sell_product`/livestock sale, `end_phase`/`advance_one_day`.

## UX coverage
| Action | Guided Farm | Manual | AI | Gap |
|---|---|---|---|---|
| Herd status | Yes | Yes, herd picker | Job only | No newborn/window countdown |
| Give colostrum | Missing | Yes (`herdId`, litres, calves) | Job only | No Guided action or due list |
| Balance minerals | Missing | Yes via `manage_livestock` | Job only | No deficiency flags shown |
| Assess copper risk | Missing | Yes (read-only) | Job only | No toxicity warning near the mineral form |
| Assist birth | Missing | Yes via `parturition` | Job only | No dystocia alert or action |
| Time advance | Yes | Yes | n/a | No calving-window prompt |

## Critical gaps
1. **No neonatal surface.** Due births, newborns, hours left in the colostrum window and fed/missed counts are never presented as a card; only raw herd status text is available.
2. **Guided lacks the persona actions.** `action-catalog.ts:41` has no colostrum, minerals or assist-birth entry.
3. **Copper safety is invisible at decision time.** `assess_copper_risk` exists only in the tool browser; there is no warning when sheep receive the wrong mineral mix.
4. **No calving alerts.** Dystocia risk and due dates are not surfaced with a one-click assist.
5. **No seed control.** Fixed-seed survival comparisons cannot be configured from the session form.

## Recommended UX
1. Add a **Neonatal watch** card: due dams, newborns, hours left in the window, colostrum reserve, fed/missed, and copper risk badges.
2. Add Guided chores **Give colostrum**, **Balance minerals** and **Assist birth** with herd pickers and cost/withdrawal previews.
3. Warn before a copper-toxic product and show the 28-day withdrawal beside the sale action.
4. Add calving alerts to the journal with enabling actions.
5. Add seed input to the session forms.

## Priority
P1: neonatal card and Guided colostrum/assist actions. P2: copper warning and withdrawal display. P3: seed input.

## Acceptance script
1. Start a farm with a calving herd; confirm no neonatal chore exists (current) or open Give colostrum after the fix.
2. The Neonatal watch card lists the newborn and hours left.
3. Give colostrum; fed count rises and the reserve falls.
4. Let a second newborn pass the window; it shows as missed with a survival warning.
5. Give a copper-toxic mineral mix to sheep; the risk badge and vet-cost warning appear.
6. Assist a difficult birth and confirm dam/calf outcomes in the journal.
7. Sell a treated animal and confirm the withdrawal gate explains the refusal.

## Core dependencies (out of scope)
- CN-D: colostrum feeding mutates reserve/fed counts but posts no ledger entry and consumes no replacer lot, so the intervention has no cash trace.
- `give_colostrum`, `manage_livestock`, `assess_copper_risk` and `get_herd_status` exist in core; no new core tool is needed.
