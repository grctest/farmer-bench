# Neighbour creek (Cedar Creek) - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/workers-17-neighbour-creek.md` against the current FarmBench dashboard.

## Verdict

Partially supported - Cedar Creek is a neighbour entity with standing, and manure/spray application tools enforce setbacks in the engine, but the dashboard shows no creek card, map setback band, application gate row or complaint history.

## What the prompt asks for

- Make water setbacks a visible, enforced rule rather than a surprise rejection.
- Show the creek's location, distance and buffer on the map and in every relevant action.
- Make manure and spray decisions water-aware.
- Make standing and water-quality consequences legible.
- Keep the interaction working: a water body is a counterparty key, not a character.
- Provide the Neighbours card for Cedar Creek, the map with the water body and setback band, manure and spray planners, and water-rights notes.
- Show "Cedar Creek, water body", 0.4 km south, standing band, and a note that setbacks apply.
- Provide an application gate row inside manure and spray dialogs with distance and required setback.
- Provide a complaint history (runoff, odour, drift) with responses and a water-rights card.
- Preview the exact setback check, distance and what changes if the buffer moves.
- Warn "Setback isn't met" and "Runoff risk is high after rain".
- After commitment: application result, standing delta if a complaint occurs, and a journal line.
- A blocked application is non-destructive: no input consumed.
- Recover from setback blocked (Adjust, Change field), runoff complaint (Respond, Add buffer, Review storage), missing key (keep last state) and standing collapse.
- In AI mode, show the gate result, distance and standing effects.
- Setback as number and map band, distances in player units, gate rows icon plus text, list equivalent, reduced motion.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| View the creek card | no | no | no | `neighbours` is in `TurnContext.observation`; no component reads it |
| Map with water body and setback band | no | partial | no | `farm-map.tsx` draws fields only; no water or buffer |
| Manure application near water | no | partial | no | Manure tools are specialist tools in `PlayScreen`'s tool browser; setbacks are engine-enforced |
| Spray near water | partial | partial | no | `action-catalog.ts` `spray` targets a field; no creek gate or buffer input |
| Adjust setback | no | partial | no | Raw numeric field if the tool schema exposes one; no recalculation feedback |
| Respond to a complaint | no | no | no | Complaint records are not surfaced |
| Water rights card | no | partial | no | Water-rights tools exist in the registry; no card |
| Standing band and history | no | no | no | Standing is a raw neighbour field |
| Preview gate result | partial | partial | no | `PreviewResults` shows code/sections/primitive details |
| Blocked application with a fix | partial | partial | no | Engine code appears in `lastResult`; no named creek, distance or buttons |
| AI water-setback view | no | no | no | `AIScreen.tsx` streams raw log lines |

## Gaps

- `src/_astro/src/components/game/records-dialog.tsx` is the only creek surface (id plus detail).
- `src/_astro/src/game/action-catalog.ts` spray and amendment actions have no buffer input and no water gate row.
- `src/_astro/src/components/play/farm-map.tsx` has no water line or setback band; it takes fields only.
- `src/_elysia/app/src/sessions/observation.ts` has neighbour distance/bearing/kind in the observation but no typed projection; water-rights status is buried.
- `src/_astro/src/components/game/journal-panel.tsx` shows a runoff complaint as plain alert text with no response action.
- `src/_elysia/app/src/sessions/manager.ts` preview cannot return the setback gate result in a structured row.

## Proposed UX

- **Creek card (Guided, Neighbours):** "Cedar Creek - water body", 0.4 km south, standing "55 - Neutral", and a plain line "Setbacks apply to manure and spray near this water." Actions Complaints, Water rights.
- **Map:** a blue water line along the south edge with a shaded setback band, and the fields that touch it outlined. A list alternative: "South 40 - within setback" etc.
- **Application gate row (in manure and spray dialogs):** "Cedar Creek 0.4 km south - setback 30 m required, 18 m applied - Blocked" with an Adjust buffer input and Change field link.
- **Complaint history:** runoff, odour and drift entries with date, standing delta and response status. Open complaints show Respond.
- **Water rights card:** right, limits, current status and curtailment.
- **Runoff risk note:** "Runoff risk is high after rain" next to the precipitation forecast.
- **Primary flow:** manure dialog opens -> gate row reads Blocked -> Adjust buffer -> row recalculates to Pass -> preview -> apply -> success journal line; if a complaint lands, the creek card shows it with Respond.

## Data and server needs

- Add a typed `neighbours` projection including kind (`water_body`), distance, bearing, standing and band.
- Add a `waterRights` projection (right, limit, status, curtailment) if not already in a typed slice.
- Add setback requirements to the application context and return gate rows (distance, required, applied, pass) from `PreviewResult`.
- Surface runoff/odour/drift complaints as actionable alerts with neighbour id and repair tools.
- Keep blocked applications side-effect free in the envelope (engine) and show the named creek and distance in the UI.
- Add `GET /api/sessions/:sessionId/neighbours/:neighbourId`; reuse `/preview`.

## Accessibility

- The water setback is a number and a map band, not just a color.
- Distances follow the player's unit setting.
- Gate rows are icon plus text.
- The map has a list equivalent for fields and setback status.
- Reduced motion removes water animation.
- Complaint dialogs explain the complaint kind before response options.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student applying manure near the creek sees the setback requirement before committing.
- [ ] A blocked application names the creek, the distance and the fix.
- [ ] Standing changes are visible with a reason.
- [ ] The water body is shown as a counterparty with a working relationship, not a persona.
- [ ] No application near water can bypass the gate.

## Core dependencies (out of scope)

- Setback distances, runoff and drift risk, standing deltas, water-right limits and curtailment are engine rules. The UX shows them.
- The creek catalog entry (0.4 km south, water-body flag) is catalog data; the UX reads it.
