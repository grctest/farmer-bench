# Mulcher - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/equipment-22-mulcher.md` against the current FarmBench dashboard.

## Verdict

**Not supported** - mulch and terminate-cover are raw work-order operations; Guided's "Terminate a crop" is a different verb, and no N-credit, residue or order preview exists.

## What the prompt asks for

- Make cover-crop termination a meaningful decision: when to terminate, how much biomass N is on the table, what residue remains.
- Teach the order effect: mulch before tillage earns an establishment bonus; mulch after the window does not.
- Keep the two operations distinct: `mulch` for residue management, `terminate_cover` for ending the cover.
- Keep wear, service, breakdown, repair and lay-up on one asset page.
- Be honest about calibration: show only what the engine consumes.
- Keep every termination traceable to nitrogen, residue and the next crop.
- Provide a Cover Termination Planner, cover panel, order tip, mulcher asset page, shop compare and termination log.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Terminate a cover | partial | partial | no | Guided "Terminate a crop" maps to `terminate_crop` (`action-catalog.ts:111-119`), not the `terminate_cover` work-order operation |
| Mulch residue | no | partial | no | `mulch` is a work-order operation (`equipment.ts:12-26`); no Guided mapping |
| Distinguish mulch vs terminate | no | no | no | One generic Terminate button; the two operations are not explained |
| Biomass N and residue preview | no | no | no | Cover-mix observation has biomass/stage (`observe-views.ts:2050-2070`) but no UI preview of N or residue |
| Establishment bonus / order effect | no | no | no | No order tip and no planting-bonus projection |
| Immature-cover warning | no | no | no | No warning is rendered |
| Calibration status | no | partial | no | `calibrate_equipment` exists as a separate form; no mulcher status |
| Condition / repair / lay-up | no | partial | no | Holdings condition/down (`holdings-card.tsx:64-81`) |
| Termination log with N and next crop | partial | partial | no | Local journal and generic records (`records.ts:135`) |

Legend: yes = a dedicated player-facing surface; partial = reachable through a generic form, list or log; no = absent.

## Gaps

- **The two operations are conflated.** The Guided Terminate action is a different tool from the mulcher's `terminate_cover` work order, so the player cannot learn the distinction the prompt is built around.
- **No planner.** There is no field picker with cover species, biomass estimate, days to planting and trafficability, and no operation toggle with an N/residue/bonus preview.
- **No cover panel.** Biomass meter, N estimate, expected residue and a terminate-now / wait recommendation are absent, even though some cover-mix data is already observed.
- **No order teaching.** The "+2.5% establishment for mulch before tillage" lesson and the missed-bonus explanation have no UI.
- **No immature-cover warning.** Terminating early is not flagged as low-N.
- **Calibration is not honest.** No status is shown at all; if the engine has no mulcher calibration consumer, the prompt asks for read-only status, not a dead dial.
- **No asset page or shop compare** (75 hp, 4.6 m, 8 ac/h).

## Proposed UX

- **Cover Termination Planner** from a cover field's card: field picker with species, biomass estimate, days to planting and trafficability; operation toggle (Mulch vs Terminate cover); depth if exposed; preview of N credit, residue, establishment bonus, fuel, hours and cost.
- **Cover panel:** stand illustration, biomass meter, N estimate, expected residue after termination, and a terminate-now / wait recommendation.
- **Order tip:** "Mulch before tillage earns a +2.5% establishment leg. Mulch after tillage and you miss it." with a plan-order shortcut.
- **Mulcher asset page:** condition ring, hours, service due, calibration status (read-only if there is no live consumer), attached tractor.
- **Shop compare card:** new / used / lease, 75 hp, 4.6 m, 8 ac/h.
- **Primary flow:** cover panel "82% biomass potential - terminate before planting" -> planner -> choose operation -> preview N/residue/bonus -> run -> N credit posts and the next planting card shows the bonus or its absence.

## Data and server needs

- Promote the cover-mix observation block (stage, biomass, service credit, termination window) into the field UI (`observe-views.ts:2050-2070`).
- Return typed preview details for `mulch` and `terminate_cover` work orders: N credit, residue cover, establishment bonus, order warning, fuel, hours, cost.
- Add a planting-bonus field to the next planting preview so the order effect is visible.
- Add mulcher condition/hours and calibration status to the machinery projection.
- Record termination events with biomass N, residue and next-crop outcome in typed records.

## Accessibility

- The operation toggle and field picker are operable by keyboard; the preview precedes the primary action.
- N and residue are shown as numbers plus a simple bar, not colour alone.
- Reduced motion removes residue animation.
- Units are shown (ac, ac/h, kg N, %, h, L, hp, m); money uses separators.
- The cover panel has a text summary for screen readers.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] `mulch` and `terminate_cover` are presented as distinct actions with distinct results.
- [ ] The establishment bonus is previewed when mulch precedes tillage and explained when it is missed.
- [ ] Terminating an immature cover warns about low N and offers to wait.
- [ ] Fuel, hours, condition and cash change exactly once.
- [ ] Calibration appears only if it has a live effect.
- [ ] The termination log persists and is inspectable.
- [ ] Retrying a rejected job does not double-charge or double-terminate.

## Core dependencies (out of scope)

- The exact biomass-N, residue, establishment-bonus and yield math, fuel burn and cover growth are engine-owned.
- Working width, tractor requirement and operations come from the catalog.
- Whether a mulcher calibration debit has a settlement consumer is engine-dependent; if not, show calibration as read-only status rather than a live dial.
- Repair quotes, downtime and auction economics are engine numbers.
