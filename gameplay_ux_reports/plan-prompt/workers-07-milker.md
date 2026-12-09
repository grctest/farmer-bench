# Milker (milking and parlor care specialty) - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/workers-07-milker.md` against the current FarmBench dashboard.

## Verdict

Partially supported - milk collection and parlor equipment are available through generic herd and equipment tools, but there is no parlor card, milking schedule, bulk tank gauge, milk-hold banner or specialty chip.

## What the prompt asks for

- Make the milking rhythm visible: two to three milkings a day, sized to the herd.
- Turn milk quality into cause and effect: parlor care, tank temperature, mastitis and withdrawal.
- Protect the player from a residue mistake with clear gates and a plain-language reason.
- Show that a specialty is a capability on a worker, not a separate wage band.
- Keep the parlor recoverable when a milker is absent, hurt or quits.
- Provide a dairy parlor card (sessions done/upcoming/missed, milker chip, tank temperature with safe zone, somatic cell count and trend).
- Provide a milking schedule strip (day timeline with two or three blocks; missed blocks become labelled gaps).
- Provide a bulk tank gauge (temperature, fill level, "cold since") and a milk-hold banner (withdrawal, days left, animals, sell date).
- Provide a crew specialty chip: "Milker: skilled" or "Milker needed: skill 0.5+".
- Preview cows, hours, expected volume, tank temperature effect and any quality gate before milking.
- Warn before skipping a milking, chilling late or selling during withdrawal.
- Show a missed milking as missed and record its consequence; never silently skip.
- Itemize quality deductions on the milk check.
- Support assign milker, adjust schedule, treat mastitis, read tank, sell milk and train a worker.
- In AI mode, show each milking decision and its quality outcome; when bought, show the robotic milker as an automation card.
- Keyboard path, number-plus-word gauges, unit switching (litres/gallons), withdrawal as day number and date, reduced motion and reflow.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Assign a milker specialty | no | partial | no | `manage_workforce` is a Guided shortcut and Manual tool; `workforce-panel.tsx` shows certs but no specialty chip |
| Run a milking | partial | partial | no | `action-catalog.ts` `collect` on `manage_livestock`; `milk_test` is a Manual tool |
| Milking schedule (2-3/day, start times) | no | no | no | No schedule data is projected or rendered |
| Bulk tank gauge and temperature | no | no | no | Bulk milk tank is an equipment item in the registry (`equipment-13`); `holdings-card.tsx` shows machines as name plus condition only |
| Milk hold / withdrawal banner | partial | partial | no | `WITHDRAWAL_ACTIVE` is explained in `language.ts` after the fact; no banner or release date |
| Mastitis treatment | partial | partial | no | `treat` action and herd health tools exist; no parlor-linked case view |
| Sell milk with quality deductions | partial | partial | no | `sell` action; settlement detail is a `lastResult` code row |
| Parlor card / tank / schedule screens | no | no | no | No component exists |
| Missed milking shown as missed | no | no | no | No schedule or gap state |
| Robotic milker automation card | no | partial | no | Equipment purchase tool only |
| AI milking decision view | no | no | no | `AIScreen.tsx` streams raw log lines |

## Gaps

- `src/_astro/src/components/game/workforce-panel.tsx` has no specialty chip and the raw `manage_workforce` label; nothing links a milker to the dairy herd.
- `src/_astro/src/game/action-catalog.ts` has no milking verb beyond generic collect, no schedule, no tank or hold action.
- `src/_astro/src/game/view-model.ts` drops production fields from herds; `herdTiles` keeps species and head only.
- `src/_astro/src/components/game/selected-entity.tsx` is the only herd detail and shows one summary line plus generic buttons.
- `src/_elysia/app/src/sessions/observation.ts` projects workers without specialty and herds as raw records; milk volume, tank temperature, SCC and withdrawal are not typed anywhere.
- `src/_astro/src/components/game/journal-panel.tsx` shows withdrawal blocks only as an explained code in the turn list.

## Proposed UX

- **Dairy parlor card (Guided, right column or under the herd tile):** header "Dairy parlor - 84 cows"; three milking blocks (05:30 done, 13:30 upcoming, 21:00 missed) with a labelled gap; assigned milker chip; tank gauge "4.1 C - cold" with a safe band and a fill bar; SCC "182k, improving" with a trend arrow.
- **Milk-hold banner:** full-width amber bar "Milk held: antibiotic withdrawal, 2 days left - sell on day 14" with the animals involved and View animals. While visible, Sell milk is disabled with the reason.
- **Milking dialog:** cows, hours, expected volume, wage, tank temperature after and any quality gate, then Confirm. A skipped milking card explains the yield and mastitis risk.
- **Schedule editor:** milkings per day (2/3), start times, and a warning when the herd size makes the window unrealistic. Changes are previewed as tomorrow's strip.
- **Parlor recovery:** when no milker is available the card says "No milker today" with Assign worker, Hire and Train buttons, and the schedule offers reassignment instead of zero production.
- **Milk check:** a statement card with volume, base price, quality deductions itemized, and net; each deduction links to its cause (SCC, temperature, hold).
- **Primary flow:** parlor card says "Milking due" -> Assign or confirm milker -> preview -> milk -> tank and volume update -> quality panel moves -> sell when the hold clears.
- **Empty state:** "No milker assigned. The parlor won't run without one." with Assign a worker.

## Data and server needs

- Extend `TurnContext.workers` with specialty and specialty skill floor, and add a `milker` assignment per herd.
- Add a `dairy` projection per herd: milkings per day, tank temperature, fill, cold-since time, SCC, withdrawal days and release date, expected volume and quality deductions.
- Add `parlorAssets` (milking parlor, bulk tank, robotic milker) with condition and automation status to the machines/housings projection.
- Extend `PreviewResult` for milking tools with volume, tank effect, wage and gate results.
- Surface milk-sale settlement lines (gross, deductions, net) in `SessionDetail` instead of a single code row.
- Add `GET /api/sessions/:sessionId/dairy` and reuse `/preview`; keep withdrawal fields visible through `redactSeeds` (they do not contain seed values).

## Accessibility

- Keyboard path: parlor card -> milking block -> worker picker; Esc closes and returns focus to the block.
- Tank and quality gauges carry numbers and words ("4.1 C, cold"), not color alone.
- Volume follows Settings (litres or gallons) with the other unit on hover; withdrawal shows both day number and date.
- Reduced motion stops gauge animation; schedule changes announce in a live region.
- Milking blocks are large targets and reflow to a vertical list on narrow screens.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can assign a milker and run a milking without reading JSON.
- [ ] The parlor refuses to run without the specialty and says exactly what is missing.
- [ ] A withdrawal hold is visible on the milk lot and blocks the sale with a reason and a release date.
- [ ] Tank temperature and somatic cell count are visible before the milk check, with their effect explained.
- [ ] A missed milking is shown as missed and its consequence is recorded.
- [ ] No screen invents a separate milker wage band.

## Core dependencies (out of scope)

- Milking hours per cow, quality penalties, mastitis rolls, tank cooling curve and the specialty skill floor are engine rules. The UX displays and explains them.
- The robotic milker's internal automation effects are engine-side; the UX shows status and schedule only.
- Off-duty life is absent by design; no housing or family screens.
