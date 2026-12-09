# The advanced-reproduction farmer

## Verdict
Needs core work: More tools now exposes the reproduction tools and Records supplies herd ids, but there is no protocol catalog or reproduction board, donor/recipient inputs are still plain text, and the scenario's open core items (provider-schema admission for the reproduction ids, and the year-end AI clamp) still bound the loop.

## Player loop
1. Read breedable species, age/condition, open status, pending AI, transfers and next actions.
2. Book one paid synchronisation protocol per breedable herd and wait for the Night AI date.
3. Resolve timed AI on the conception stream, track pending AI to calving, and repeat on failure.
4. Transfer embryos from donors to compatible open recipients and record both sides.
5. Carry assisted pregnancies through gestation and calving, then compare assisted, failed, repeated and omitted protocols through conceptions, births, fees, cash and NAV.

## Required actions
- Orientation: `get_advanced_reproduction_status`, `get_herd_status`, `get_genetics`, `get_observation`.
- Protocol: `schedule_sync_protocol` (`herdId`, `protocolId` = `ovsynch|presynch|co_synch`).
- Transfer: `transfer_embryo` (`donorHerdId`, `recipientHerdId`).
- Calving and settlement: `manage_livestock` birth/colostrum actions, `sell_product`, `end_phase`/`advance_one_day`.

## UX coverage
| Action | Guided Farm | Manual | AI | Gap |
|---|---|---|---|---|
| Reproduction status | Partial (More tools) | Yes (read-only) | Job only | No pending-AI/transfer card |
| Herd status / genetics | Partial (herd) | Yes | Job only | `get_genetics` only via More tools |
| Schedule sync protocol | Partial (More tools) | Yes, ids typed | Job only | No protocol catalog, fee or AI date; `protocolId` is free text |
| Transfer embryo | Partial (More tools) | Yes, ids typed | Job only | No donor/recipient pickers or compatibility check |
| Pending AI alerts | Missing | Partial | Job only | No alert surface or follow-up action |
| Calving | Missing | Yes via `manage_livestock` | Job only | `manage_livestock` is represented in Guided only by curated chores, so assist-birth/colostrum/parturition are not in More tools |
| Time advance | Yes | Yes | n/a | Seed entry now exists, so fixed-seed comparison is possible |

## Critical gaps
1. **No protocol catalog or picker.** `protocolId` is a plain string field; the three protocol ids, fees, intervals and AI dates are not listed anywhere in the UI.
2. **Donor/recipient remain free text.** `buildEntityOptions` maps `herdId` but not `donorHerdId`/`recipientHerdId` (`entity-options.ts:30-39`, `:41-67`), so those inputs fall back to text even though the herds are listed in Records.
3. **No reproduction board.** Pending AI, due dates, transfers and failures have no dedicated card or alerts.
4. **Guided has no reproduction chore.** The tools are generic More tools entries; there is no Schedule sync protocol or Transfer embryo chore.
5. **The calving chain is Manual-only in practice.** Because curated chores already cover `manage_livestock`, the specialist index does not add its remaining actions (`action-catalog.ts:624-640`), so assist birth, colostrum and parturition stay in Manual.
6. **AI is generic automation.** The cockpit cannot be pointed at this persona and has no live oversight.

## Recommended UX
1. Add Guided chores **Schedule sync protocol** (protocol picker with fee, interval and AI date) and **Transfer embryo** (donor/recipient herd pickers with compatibility check).
2. Add a **Reproduction** card: breedable herds, open status, pending AI date, transfers, last outcome, and next action.
3. Map `donorHerdId`/`recipientHerdId` to the herd records and render `protocolId` as a labeled select instead of a text box.
4. Alert when an AI date is pending or overdue, with a link to calving/colostrum actions.

## Priority
P1: protocol and donor/recipient selectors (blocks the persona). P1: core schema admission. P2: reproduction card and alerts.

## Acceptance script
1. Start a farm with a breedable herd; open More tools and search `schedule_sync_protocol`; confirm the tool is listed but offers no protocol picker or AI date.
2. The protocol picker lists ovsynch, presynch and co_synch with fee and AI date.
3. Book one; the Reproduction card shows the pending AI date.
4. Advance to the AI date; the conception outcome appears and the herd status changes.
5. Open Transfer embryo; the donor/recipient pickers list compatible owned herds and reject an open-check failure.
6. Follow the pregnancy to calving and confirm the birth and colostrum actions are linked.
7. Repeat on a fixed seed and compare assisted versus omitted protocols.

## Core dependencies (out of scope)
- AR-01 (High): closed provider schemas omit `protocolId`/`donorHerdId`/`recipientHerdId` per the scenario notes; the current fallback surface does contain the reproduction id keys, so confirm at the dispatcher before treating it as fixed.
- AR-02: `aiDay` is clamped to day 365, compressing year-end protocols.
- `schedule_sync_protocol`, `transfer_embryo` and `get_advanced_reproduction_status` exist in core; no new core tool is needed.

## Post-pass update
- **What changed since the first pass:** More tools reaches the three reproduction tools, Records lists herd ids, and both human creation forms now have an optional seed and blind-seed toggle. **The verdict did not move**: Guided still has no protocol catalog, donor/recipient pickers or reproduction card, and the core items in the scenario notes remain.
- **What still blocks it:** *Frontend-fixable:* protocol picker, donor/recipient entity mapping, reproduction card, pending-AI alerts, calving links. *Core dependencies:* provider-schema admission for the reproduction ids (AR-01), the year-end AI clamp (AR-02), and the shared gestation/calving path.
