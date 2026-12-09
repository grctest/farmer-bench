# The routine-procedures farmer

## Verdict
Playable with manual fallback: workforce hiring, training and treatment are in Guided, but the five routine procedures are off-menu in Manual's derived action list and absent from Guided, with no welfare or follow-up surface.

## Player loop
1. Read procedure history, species eligibility, due follow-ups, operator qualifications and next actions.
2. Match each procedure to a skilled operator and confirm the certification gate.
3. Pay the per-head fee and accept the seeded complication risk.
4. Treat complications, respect withdrawal and sale gates, and record bounded procedure history.
5. Compare skilled, under-skilled, repeated and skipped procedures through welfare, production, sale access, cash and NAV.

## Required actions
- Orientation: `get_herd_status`, `get_welfare_report`, `get_observation`.
- Procedure execution: `manage_livestock action=dehorn|castrate|tag_id|hoof_trim|dental`.
- Workforce: `manage_workforce`, `hire_worker`, `train_worker`.
- Health interplay: `manage_livestock action=treat`, vet/birth actions, sale gate.
- Settlement: `sell_product`/livestock sale, `end_phase`/`advance_one_day`.

## UX coverage
| Action | Guided Farm | Manual | AI | Gap |
|---|---|---|---|---|
| Herd status / welfare | Partial (herd) | Yes (welfare read-only) | Job only | No welfare index in Guided |
| Dehorn / castrate / tag / hoof / dental | Missing | Off-menu | Job only | Actions absent from the derived `action` list |
| Hire / manage / train crew | Yes | Yes | Job only | No link from procedure to needed specialty |
| Treat complications | Yes (`treat`) | Yes | Job only | No follow-up deadline |
| Sale gate | Partial (`sell`) | Yes | Job only | Withdrawal not shown beside sale |
| Time advance | Yes | Yes | n/a | No procedure follow-up prompt |

## Critical gaps
1. **The procedure actions are not published.** `manage_livestock`'s description lists many actions but not `dehorn`, `castrate`, `tag_id`, `hoof_trim` or `dental`, so `withDerivedActionEnum` never offers them in the Manual action select. The handler supports them (`registry-livestock-husbandry.ts:1578-1582`), but the UI cannot reach them.
2. **Guided has no procedure entry.** `action-catalog.ts:41` covers only generic livestock actions.
3. **No welfare or follow-up surface.** `get_welfare_report` is buried in the tool browser, and `followUpDueDay` has no reader (core RP-02).
4. **No operator-skill guidance.** The form does not show which crew member has the required skill or livestock-safety certification.
5. **No seed control.** Complication outcomes cannot be compared on a fixed seed from the session form.

## Recommended UX
1. Add a **Procedures** card per herd: eligible procedures by species, per-head cost, operator skill/cert badge, complication risk, last done and next due.
2. Add Guided actions for each procedure with herd and operator pickers and a clear "under-skilled" explanation.
3. Publish the procedure action names in the tool description or add an explicit action enum so Manual's select includes them.
4. Link a procedure to the workforce screen when the crew lacks the specialty or certification.
5. Show welfare index and withdrawal/sale gate beside the herd.
6. Add seed input to the session forms.

## Priority
P1: expose the five procedure actions in the Manual action list and add Guided shortcuts. P2: procedures card with operator skill/cert and follow-ups. P3: welfare index and seed input.

## Acceptance script
1. Start a farm with cattle and a skilled worker; confirm no procedure chore exists (current) or open Dehorn after the fix.
2. The dialog shows eligible species, per-head cost, operator skill/cert and complication risk.
3. Attempt with an unskilled operator; the UI explains the gate and links to workforce.
4. Train the worker, retry, and confirm a bounded procedure record and cash posting.
5. Trigger a complication; a treatment follow-up appears with a deadline.
6. Sell the animal and confirm the withdrawal gate is explained.
7. Open `/play`, choose `manage_livestock`, and confirm the action list includes the five procedures.

## Core dependencies (out of scope)
- RP-02: `followUpDueDay` has no reader and no alert/enabling tool.
- RP-03: handler-vs-engine species codes and id collisions remain Low.
- `manage_livestock`, `manage_workforce` and `train_worker` exist in core; no new core tool is needed.
