# Chain reaction and cross-entity propagation - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/consequences/cross-system/03-chain-reaction-and-cross-entity-propagation.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Office Chains tab and the History complaint chain already show one origin per view, a dated hop list, a hop inspector with honest "not published" states, a coincidence note and a break card that computes stopped, continuing and residual hops. But there is still no chain map with a terminal outcome node, no paid break, no affected-id links, and a hop is still drawn from any id-valued field the projection records rather than a proven carrier read at the target - the header claims the stronger rule the builder does not implement.

## Since the last report

- **Remains** - carriers are still a typed `EntityCarrierView` pair (field + targetId) on each record (`src/_elysia/app/src/protocol.ts:1142-1146`; `src/_elysia/app/src/sessions/records.ts:188-214,280-288`) and the chain builder reads only those (`src/_astro/src/game/chain-plan.ts:132-148`). The projection still derives them from any id-valued key, so a shared id still draws a hop without reader proof (`records.ts:205-212`).
- **Remains** - the chain view is still a list, not a map: no origin node, no edges, no terminal node (`src/_astro/src/components/game/chain-view.tsx:117-307`). `terminalIds` is still computed (`src/_astro/src/game/chain-plan.ts:247-250`) and still never rendered.
- **Remains** - the break card still has no paid verb; the quote is an explicit `NotPublished` (`src/_astro/src/components/game/chain-view.tsx:254-257`) and stopped/continuing/residual are raw id lists (`:258-281`).
- **Remains** - the affected list is still grouped plain text with no link to a downstream record (`src/_astro/src/components/game/chain-view.tsx:292-306`).
- **Remains** - the whole-view `BasisChip basis="settled"` is still shown above rows that say "Not published" (`src/_astro/src/components/game/chain-view.tsx:60` vs `:198-238`).
- **Remains** - the History desk still renders a complaint-chain panel with hop rows, an inspector and a break card (`src/_astro/src/components/game/history-desk.tsx:816-939`, mounted at `:1026`) over persisted notice ids (`src/_astro/src/game/chain-plan.ts:502-526,545-560`), and each hop row still prints the raw carrier id (`src/_astro/src/components/game/history-desk.tsx:875-877`).
- **Remains** - the origin count badge still prints the already-capped chain count (`src/_astro/src/components/game/chain-view.tsx:59`), so "24 origin(s)" can be a silent truncation with no "of N" total (`src/_astro/src/game/chain-plan.ts:16-17,330-339`).
- **Newly found** - the hop inspector labels the target "Reader" (`src/_astro/src/components/game/chain-view.tsx:190-197`) although `readerId` is just `edge.toId` (`src/_astro/src/game/chain-plan.ts:223`): the label asserts a read the projection never proves.
- **Newly found** - hop rows show only `severityAtTarget` (`src/_astro/src/components/game/chain-view.tsx:166-170`), never `severityAtSource`, so a symptom at the source end of a hop is invisible in the row while the inspector shows both (`:198-219`).
- **Newly found** - a chain that is a cycle has no terminal node by construction: every node is a `fromId`, so `terminalIds` is empty (`src/_astro/src/game/chain-plan.ts:246-250,319-329`) and the "Cycle origin" badge (`src/_astro/src/components/game/chain-view.tsx:101-103`) is the only clue.
- **Newly found** - the complaint break card's "Stops" row is only the chosen carrier id (`src/_astro/src/components/game/history-desk.tsx:921`; `src/_astro/src/game/chain-plan.ts:551-558`), which reads like a break preview even though no break action exists.

## What the prompt asks for

- One origin and one map per propagated consequence: where it started and every entity it reached.
- Real links only: a hop exists only when a persisted carrier at the source is read by the target - never because two failures share a day.
- Every hop inspectable: carrier, reader, severity at each end, first day and what would stop it.
- A break at a known cost: each paid break shows which hops it stops and which it leaves running.
- No free exit: no relabel, donation, feed diversion, alternate buyer or collateral path escapes the chain.
- Every affected id named in the alert or affected list, not only the first.
- Year-boundary memory: a chain that matures next season stays on the map with its stamps.
- A chain map with origin node, dated hops and a terminal node for sale, refusal, liability or NAV effect; a hop inspector; a break card; an affected list grouped by kind; standing cards; a downstream revenue card; a carryover card.
- Coincident failures labelled as separate chains, and an honest "the engine does not track a link" state.
- A break receipt in the inspector (hops stopped, hops continuing, residual), not a silently changing map.
- Keyboard navigation between hops, a list equivalent with the same information, reduced motion, and a 360 px fallback with 44 px targets.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| One origin per chain view | yes | no | no | Origin list with `aria-pressed` selection `src/_astro/src/components/game/chain-view.tsx:78-113`; builder `src/_astro/src/game/chain-plan.ts:282-339` |
| Chain map with dated hops | partial | no | no | Dated hop list only `src/_astro/src/components/game/chain-view.tsx:135-175`; no map node or edge |
| Terminal outcome node | no | no | no | `terminalIds` computed `src/_astro/src/game/chain-plan.ts:247-250`, never rendered; empty for cycles |
| Real carrier-read links only | partial | partial | no | Carrier field pairs `src/_elysia/app/src/sessions/records.ts:188-214`; no read-at-target proof |
| Hop inspector (carrier, reader, severity, day) | partial | no | no | `src/_astro/src/components/game/chain-view.tsx:184-240`; `src/_astro/src/game/chain-plan.ts:341-367` |
| Break with known cost and action | partial | no | no | Reachability `src/_astro/src/game/chain-plan.ts:402-440`; quote unpublished `src/_astro/src/components/game/chain-view.tsx:254-257` |
| Affected ids named and linked | partial | no | no | Grouped text `src/_astro/src/components/game/chain-view.tsx:292-306` |
| Coincident failures kept separate | yes | n/a | n/a | `src/_astro/src/game/chain-plan.ts:442-467`; note `src/_astro/src/components/game/chain-view.tsx:312-324` |
| Cycle origin kept visible | yes | n/a | n/a | Badge `src/_astro/src/components/game/chain-view.tsx:101-103`; cyclic origin pass `src/_astro/src/game/chain-plan.ts:319-329` |
| Standing / complaint chain | partial | no | no | Complaint panel `src/_astro/src/components/game/history-desk.tsx:816-939`; standing `src/_astro/src/components/game/counterparty-panel.tsx:180-260` |
| Year-boundary chain memory | partial | no | no | `crossesYear` note only `src/_astro/src/components/game/chain-view.tsx:129-134`; no carried map |
| Honest "no tracked link" state | yes | n/a | n/a | `NO_TRACKED_LINK` `src/_astro/src/game/chain-plan.ts:27-29` |
| List fallback and keyboard hops | partial | no | no | Buttons in a list `src/_astro/src/components/game/chain-view.tsx:139-171`; no arrow-key model |

Legend: yes = present and usable; partial = exists but incomplete, ambiguous or unreachable; no = absent. Guided Farm = `/game`, Manual = `/play`, AI cockpit = `/ai`.

## Gaps

- The chain view is a list, not a map: origin block at the top and hop buttons below, with no edges and no terminal node (`src/_astro/src/components/game/chain-view.tsx:119-175`). It lives in the Office dialog's Chains tab (`src/_astro/src/components/game/office-dialog.tsx:229-233,255-262`), several clicks from the entity that is failing; there is no chain entry on the farm map or in the entity card.
- `terminalIds` is computed on every chain (`src/_astro/src/game/chain-plan.ts:247-250`) but never rendered, so sale, refusal, liability and NAV outcomes are invisible.
- `carriersOf` keeps every id-valued field on a record, capped at 12 (`src/_elysia/app/src/sessions/records.ts:167-168,188-214`), and the chain builder turns each into an edge (`src/_astro/src/game/chain-plan.ts:132-148`). A shared `fieldId` or `buyerId` therefore draws a hop even when nothing is read at the target - the prompt's central "real links only" rule is not yet provable. The header copy at `src/_astro/src/components/game/chain-view.tsx:61-65` claims the stronger rule.
- A hop's first day is `dayOf(source) ?? dayOf(target)` (`src/_astro/src/game/chain-plan.ts:112-114,212-215`), not the hop's own stamp; when neither publishes a day the inspector says "Neither end publishes a day scalar" (`src/_astro/src/components/game/chain-view.tsx:220-227`).
- Severity is read only from a literal `severity` field (`src/_astro/src/game/chain-plan.ts:104-106`). The inspector states the absence honestly (`src/_astro/src/components/game/chain-view.tsx:198-219`), but the hop row omits severity entirely when absent (`:166-170`) rather than saying "not reported", and never shows source severity.
- The break card has no paid verb: `stopAction` is only printed as a text row (`src/_astro/src/components/game/chain-view.tsx:228-238`), the quote is explicitly unpublished (`:254-257`), and there is no once-only stamp or confirm. The player cannot break a chain from the card at all.
- Residual damage is a list of ids with no warning sentence, and the card's closing note ("Settlement is the engine's receipt; this card never posts a second break", `src/_astro/src/components/game/chain-view.tsx:282-285`) describes a receipt that does not exist.
- Chains are capped at 24 origins and 40 hops (`src/_astro/src/game/chain-plan.ts:16-17`); the builder slices after sorting (`:330-339`) without returning the total, so the header badge reports the capped number as if it were the whole farm (`src/_astro/src/components/game/chain-view.tsx:59`). A `truncated` badge exists per chain (`:104-106`) but there is no global "showing 24 of N".
- Affected ids are plain monospace text grouped by kind (`src/_astro/src/components/game/chain-view.tsx:296-304`); they do not open the downstream record.
- No standing card, downstream revenue card or carryover card appears on the chain view; standing lives in separate desks (`src/_astro/src/components/game/counterparty-panel.tsx:180-260`).
- The complaint chain names the standing delta per hop (`src/_astro/src/components/game/history-desk.tsx:904-907`) but shows no multiplier trend and no link back to the neighbour record; severity is a static "not reported" line (`:908-910`).
- The whole-view `BasisChip basis="settled"` (`src/_astro/src/components/game/chain-view.tsx:60`) contradicts hops whose severity, day and stop condition are unpublished - a trust problem, not a per-value basis.
- No "already broken" receipt exists because no break exists; the prompt's duplicate-attempt state has no home.

## Proposed UX

- **Entry points:** a chain badge on the farm-map entity and on each spread row opens the chain sheet directly; the Office tab remains for browsing.
- **Origin header:** origin entity chip, cause, first day, state, and "showing 1 of N origins" with previous/next controls that name the true total.
- **Chain map:** a vertical dated spine - origin node at the top, one hop row per edge (`from -> to`, carrier field, day, severity at both ends or "not reported"), and a terminal node at the bottom labelled Sale, Refusal, Liability or NAV effect with its record id. A cycle chain says "cycle - no terminal" instead of pretending to end. At 360 px the same rows remain the map.
- **Hop inspector:** carrier field, "read by" only when a read is proven (otherwise "carrier target"), severity at source and target or "not reported", first day, status, and "what would stop it" with the enabling tool.
- **Break card:** the specific paid verb (Quarantine, Contain spill, Dry lot, Repair machine, Replace unit), its quote, a once-only stamp, the hops it stops, the hops it leaves running, residual damage, and a confirm ending in a receipt with "Do another".
- **Affected list:** chips grouped by herd, pen, lot, bin, machine, field, neighbour and buyer; each selects its record in the same sheet.
- **Standing card:** neighbour or buyer standing with the complaint or default that moved it and a link to that record.
- **Downstream revenue card:** the enterprise or order currently starved, with the estimate labelled.
- **Carryover card:** hops still live at the year boundary, with their stamps.
- **Coincidence note:** "Day 203: A and B are separate origins. The engine does not track a link between them." (Already rendered at `src/_astro/src/components/game/chain-view.tsx:312-324`.)
- **Empty state:** "No chain yet. It appears when a local failure reaches a second entity." (Already rendered at `src/_astro/src/components/game/chain-view.tsx:68-71`.)

## Data and server needs

- The records projection should emit only carriers the target actually reads, or add a `readBy` proof to `EntityCarrierView` (`src/_elysia/app/src/protocol.ts:1143-1146`; `src/_elysia/app/src/sessions/records.ts:188-214`). This is partly engine carrier semantics and partly projection filtering.
- A persisted hop first day and source, rather than a value inferred from either record (`src/_astro/src/game/chain-plan.ts:212-215`).
- A terminal link from a chain to the settlement, refusal, liability or NAV posting record so the terminal node can be real.
- Break quote and once-only stamp from the catalog or preview for the specific carrier verb; today the engine publishes none (`src/_astro/src/components/game/chain-view.tsx:254-257`).
- Standing delta already exists in the community slice (`src/_astro/src/game/chain-plan.ts:502-526`); add the multiplier and a neighbour id link.
- Chain carryover rows at the year boundary keyed to hop ids (`src/_astro/src/game/carryover-plan.ts:168-187` currently flattens them without hop identity).
- Severity or an explicit "not reported" per hop end in the projection, not only a literal `severity` field (`src/_astro/src/game/chain-plan.ts:104-106`).
- The true origin total before the 24-chain cap (`src/_astro/src/game/chain-plan.ts:330-339`).

## Accessibility

- Keyboard: chain list -> origin -> hop -> inspector -> break -> confirm; Tab between buttons works today (`src/_astro/src/components/game/chain-view.tsx:78-113,140-171`), but there is no arrow-key model between hops or origins and no Escape-close on the Office dialog (`src/_astro/src/hooks/use-focus-trap.ts:34-57` handles Tab only).
- With 24 origins each a button, the origin list is 24 tab stops before the detail; a roving tabindex or listbox model is needed.
- The list is the map, so no meaning lives only in an edge or arrow glyph; hop rows are text (`src/_astro/src/components/game/chain-view.tsx:148-170`).
- Severity and state are text badges, not colour alone (`src/_astro/src/components/game/chain-view.tsx:95-106,166-170`).
- Reduced motion: no animation exists to reduce; hops appear as list rows.
- 44 px targets: hop buttons are text-sized rows and the shared Button heights are 24-36 px (`src/_astro/src/components/ui/button.tsx:21-30`), below the requirement.
- 360 px: the grid falls back to one column (`src/_astro/src/components/game/chain-view.tsx:73`), so no sideways map; axe status cannot be verified by reading code and is unchecked this pass.

## Player mental model and learnability

- **Prerequisites:** a failure can affect something other than the thing that broke, and shared resources connect enterprises.
- **Likely misconception:** "Two things broke, so one caused the other." The correction: a hop is drawn only when a persisted field is read at the target, and coincident failures are shown separately (`src/_astro/src/components/game/chain-view.tsx:312-324`).
- **First success:** breaking one hop and watching two downstream alerts clear together.
- **Teaching order:** one hop -> shared capacity -> stored lot -> neighbour -> buyer standing -> year carryover.
- **Safe practice:** practice mode with the chain always visible and no irreversible outlet.

## Usability risks

- **Coincident failures are read as one chain** - prevention: separate origins and the explicit no-tracked-link note (`src/_astro/src/components/game/chain-view.tsx:312-324`); recovery: open each chain from its own origin.
- **The map becomes spaghetti** - prevention: one origin per view, a hop limit and a list fallback (`src/_astro/src/game/chain-plan.ts:16-17`); recovery: filter by entity or enterprise. Today there is no map to tangle, but also no filter.
- **A break is assumed to stop everything** - prevention: the break card lists stopped and continuing hops (`src/_astro/src/components/game/chain-view.tsx:258-273`); recovery: the inspector keeps the live hop visible.
- **Trust risk: a loss appears with no visible origin** - prevention: every terminal node links back to its origin; recovery: the settlement ticket names the record ids. Neither exists (`terminalIds` unrendered).
- **A hop with no severity is read as harmless** - prevention: "not reported" in words, styled distinctly from zero; today only the inspector says it (`src/_astro/src/components/game/chain-view.tsx:198-219`) and the row says nothing (`:166-170`).
- **The target is assumed to read the carrier** - prevention: call it "carrier target" until a read is proven; recovery: open the target record from the hop.
- **A cycle chain reads as complete** - prevention: say "cycle - no terminal" in the chain header; recovery: list the cycle members with their stamps.
- **A break is disabled with no reason** - prevention: the button says "already broken on day 203" or "needs $X cash" in text; recovery: it links to the receipt or outlet card. No break button exists.
- **The capped origin count is read as complete** - prevention: show "24 of N"; recovery: the list keeps every hop of the shown chains. Today the badge shows the capped count (`src/_astro/src/components/game/chain-view.tsx:59`).

## Emotional experience and pacing

- **Before:** curiosity, then a small jolt when the second symptom appears.
- **During:** focused diagnosis - which hop is real, which break is worth it.
- **After:** relief when a chain freezes; acceptance when a residual hop stays.
- **Peak and ending:** the peak is the break that saves two enterprises at once; the ending is the year-boundary map of what survived. Neither lands without a paid break and a terminal node.

## Juice and feedback moments

- **Hop lights up** (level 1): the new edge draws once with its day; reduced motion: the row appears in the list; sound: none.
- **Chain breaks** (level 3): the hop seals and downstream nodes dim in order; reduced motion: nodes grey instantly; sound: one satisfying latch, opt-in. Needs the break action.
- **Containment posts** (level 2): the spill card settles on the contained area and remaining liability; reduced motion: final numbers; sound: a low, calm tone, opt-in.
- **Standing drops** (level 2): the neighbour card settles on the new multiplier; reduced motion: static value; sound: one muted note, opt-in.

## Open questions

- How many hops can a student hold in view before the map should collapse into a summary?
- Should the chain default to the origin or the newest symptom?
- Is a shared id field ever a legitimate carrier, or should carriers require an explicit reader proof?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name. - The chain uses ids as labels (`src/_astro/src/components/game/chain-view.tsx:91,124,151-156`).
- [ ] Every expensive or irreversible action has a preview and a confirmation. - No break action exists.
- [ ] The result is visible in the journal/inbox and inspectable. - No break posts a result.
- [ ] Every hop names its carrier, its reader and the day it started. - Carrier yes, reader is the target id, day inferred or "not published" (`src/_astro/src/game/chain-plan.ts:212-215,223`).
- [ ] Coincident failures are never drawn as one chain. - Yes, separate origins plus a note (`src/_astro/src/game/chain-plan.ts:442-467`).
- [ ] A break shows exactly which hops stop and which continue. - Reachability is computed (`src/_astro/src/game/chain-plan.ts:407-440`) and listed (`src/_astro/src/components/game/chain-view.tsx:258-273`), but no break can be made.
- [ ] Every affected id appears in the alert or the affected list. - Grouped text only (`src/_astro/src/components/game/chain-view.tsx:292-306`).
- [ ] No outlet, donation, feed or collateral path escapes the same gate. - No terminal node is rendered (`terminalIds` unused).
- [ ] A chain that matures after the year boundary remains visible. - Only a `crossesYear` note (`src/_astro/src/components/game/chain-view.tsx:129-134`).
- [ ] No raw tool name, JSON or id appears on a node or button label; ids live in the inspector disclosure. - Hop rows show ids (`src/_astro/src/components/game/chain-view.tsx:151-156`); complaint rows print the carrier id (`src/_astro/src/components/game/history-desk.tsx:875-877`).
- [ ] Every hop shows its carrier, reader, day and severity or an explicit "not reported". - Severity is missing from the hop row when absent (`src/_astro/src/components/game/chain-view.tsx:166-170`).
- [ ] The break confirm lists the hops it stops and the hops it leaves, and ends in an in-dialog receipt. - No break confirm.
- [ ] A disabled break states its reason in text; a test names that broken hops are not re-broken and coincident failures stay separate. - No break control.
- [ ] The map has a keyboard path and a list fallback at 360 px with no horizontal overflow; axe reports no serious or critical violations with the inspector open. - List fallback yes; keyboard only Tab; axe unverified this pass.

## Core dependencies (out of scope)

- Disease, drift, water, soil, storage and machine behaviour are engine models; the map displays their persisted carriers.
- Buyer standing, refusal codes and sale gates are engine and catalog truth.
- Shared crew, machine and truck capacity are scheduler truth; the map reads the slots.
- Settlement and NAV effects are engine postings; the chain shows them but never recomputes them.
