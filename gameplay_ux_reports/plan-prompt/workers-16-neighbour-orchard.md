# Neighbour orchard (Orchard Ridge) - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/workers-16-neighbour-orchard.md` against the current FarmBench dashboard.

## Verdict

Partially supported - Orchard Ridge exists as a neighbour with a sensitive-crop flag and trade/donate tools, but there is no neighbour card, map buffer ring, spray warning strip or standing history.

## What the prompt asks for

- Make a sensitive-crop neighbour a real factor in spray decisions.
- Teach buffers and notification by showing distance, bearing and wind direction together.
- Make standing something you can see, earn and lose.
- Keep the interaction working rather than social: a counterparty, not a character with a home life.
- Provide the Neighbours directory card, the map with the orchard and its buffer ring, spray-planner warnings and standing history.
- Show "Orchard Ridge, farm", 45 acres of pumpkin, 1.2 km east, a "Sensitive crop" badge, standing band and last interaction.
- Provide a map view with the orchard plot, buffer ring and wind arrow during spray planning.
- Provide a spray warning strip that turns green -> amber -> red.
- Preview distance, buffer status and expected standing effect.
- Warn when a spray could drift toward the sensitive crop or no notification has been sent.
- After commitment: standing delta with reason, history entry, and any complaint with its cause. Nothing drift-related is log-only.
- Support view, notify, adjust buffer, trade/donate, respond to complaint and check standing.
- Recover from drift complaint (Respond, Donate, Adjust next spray), short buffer (Adjust, Wait), sensitive-crop warning and missing counterparty (retry).
- In AI mode, show standing, recent interactions and drift decisions that affected them.
- Wind as words plus arrow, distance in player units, sensitive badge as text, buffers as number and ring, keyboard timeline, reduced motion.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| View the orchard card | no | no | no | `neighbours` lives in `TurnContext.observation`; no component reads it |
| Sensitive-crop badge and buffer | no | no | no | `sensitiveCrop` is present in the observation but not projected to `protocol.ts` |
| Map with orchard and buffer ring | no | partial | no | `farm-map.tsx` shows fields only in Manual; no neighbours or buffers |
| Spray neighbour warning | no | no | no | `action-catalog.ts` `spray` has no neighbour check; `action-dialog.tsx` shows no gate |
| Notify before spraying | no | no | no | No notify tool surface |
| Trade or donate | no | partial | no | `trade_with_neighbour` and `donate` are Manual tools |
| Respond to a complaint | no | no | no | Complaint records are not surfaced; no response UI |
| Standing band and history | no | no | no | Standing is a raw neighbour field; no history |
| Preview distance/buffer/standing | partial | partial | no | `PreviewResults` shows code/sections/details only |
| AI neighbour view | no | no | no | `AIScreen.tsx` streams raw log lines |

## Gaps

- `src/_astro/src/components/game/records-dialog.tsx` is the only place Orchard Ridge could appear, as an id with a short detail.
- `src/_astro/src/game/action-catalog.ts` has no notify, respond or orchard-aware spray action.
- `src/_astro/src/components/game/shop-dialog.tsx`/`action-dialog.tsx` spray form has no buffer or neighbour field.
- `src/_elysia/app/src/sessions/observation.ts` has neighbour distance, bearing, sensitiveCrop and standing in the observation, but `protocol.ts` has no `neighbour` projection.
- `src/_astro/src/components/game/journal-panel.tsx` would show a complaint as a one-line alert with no action.
- `src/_astro/src/game/view-model.ts` has no map layout for neighbours or buffer rings.

## Proposed UX

- **Orchard card (Guided, Neighbours):** "Orchard Ridge - farm", 45 acres pumpkin, 1.2 km east, "Sensitive crop" text badge, standing "58 - Neutral", last interaction. Actions Notify, Trade, Donate, Complaints.
- **Map view:** a small farmstead map with the orchard plot, a dashed buffer ring and a wind arrow when a spray is being planned. A list alternative gives each field and its setback status.
- **Spray warning strip (inside the spray planner):** a neighbour-check row that turns from "Clear" to "Wind toward Orchard Ridge (1.2 km) - notify or wait" to "Buffer short by 12 m - blocked". Each state has icon plus text.
- **Notify dialog:** spray window, message preview, and a record of what will be sent. The history shows exactly what was sent.
- **Complaint card:** kind in plain words ("Drift complaint"), date, standing delta and Respond, Donate, Adjust next spray.
- **Primary flow:** spray planner shows amber wind warning -> Notify (or adjust buffer/window) -> preview shows "Orchard Ridge 1.2 km east, downwind. Buffer 30 of 30 m respected." -> spray -> history records the notification -> complaint (if any) appears on the card with repair options.

## Data and server needs

- Add a typed `neighbours` projection (id, kind, name, acres, mainCrop, distanceKm, bearing, sensitiveCrop, standing, band, lastInteractionDay, openComplaints, history).
- Add buffer/setback requirements per neighbour or per crop to the spray context so the UI can show "30 m required".
- Extend `PreviewResult` for spray and notify tools with distance, bearing, downwind flag, buffer result and standing delta.
- Surface complaints as actionable alerts with neighbour id and repair tools.
- Add `GET /api/sessions/:sessionId/neighbours/:neighbourId`; reuse `/preview`.
- Ensure `redactSeeds` does not hide neighbour names or standing fields.

## Accessibility

- Wind direction is words plus an arrow; distance follows the player's units.
- Sensitive-crop status is a text badge, not only an orange icon.
- Buffers are a number and a map ring, with a list equivalent.
- The history timeline is a keyboard-scrollable list.
- Reduced motion stops pulsing map elements.
- Complaint dialogs explain the kind in plain language.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can see that Orchard Ridge is a sensitive crop and where it is.
- [ ] A spray near the orchard shows the buffer and wind check before commitment.
- [ ] Notification and complaint actions update standing visibly with a reason.
- [ ] A drift complaint offers a repair path.
- [ ] The neighbour is represented as a working relationship, with no home-life content.

## Core dependencies (out of scope)

- Drift risk, buffer enforcement, standing deltas and pollinator interactions are engine rules. The UX shows them.
- The catalog entry (45 acres, pumpkin, 1.2 km east, sensitive flag) is catalog data; the UX reads it.
