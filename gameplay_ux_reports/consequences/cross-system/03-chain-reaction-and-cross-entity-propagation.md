# Chain reaction and cross-entity propagation - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/consequences/cross-system/03-chain-reaction-and-cross-entity-propagation.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Not supported - there is no chain map, no hop inspector and no break card anywhere in the dashboard; the farm board shows one entity at a time, related records are matched by id text rather than a persisted carrier, and a propagated loss can only be discovered by reading separate desk records after it has happened.

## What the prompt asks for

- One origin, one map: every propagated consequence shows where it started and each entity it reached.
- Real links only: a hop is drawn only when a persisted carrier at the source is read by the target - never because two failures happened on the same day.
- Every hop inspectable: carrier, reader, severity, first day and what would stop it.
- Break at a known cost: each paid break shows which hops it stops and which it does not.
- No free exit: no relabel, donation, feed diversion, alternate buyer or collateral path escapes the chain.
- All affected ids named: the alert lists every reached entity, not only the first.
- Year-boundary memory: a chain that matures next season stays on the map with its stamps.

## Current UX support

Legend: yes = a dedicated surface exists today; partial = reachable through a generic form, record dump or single-value gauge; no = nothing in the dashboard reads it.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Chain map from origin to each reached entity | no | no | no | Farm board draws field tiles and entity buttons only `farm-board.tsx:155-290`; selected entity shows a summary and actions `selected-entity.tsx:44-96` |
| Spread tab on an entity drawer | no | no | no | No spread view; Related records lists id matches `office-dialog.tsx:410-412` via `office-links.ts:16-39` |
| Hops drawn only from a persisted carrier read by the target | no | no | no | `relatedRecords` matches shared id text `office-links.ts:20-37`; no carrier/reader field in `EntityRecordView` `protocol.ts:636-644` |
| Hop inspector: carrier, reader, severity, first day, stop condition | no | no | no | Nothing renders a hop; records expose flat scalars `sessions/records.ts:149-165` |
| Break card: quote, stopped hops, continuing hops, residual | no | no | no | Generic action preview `action-dialog.tsx:130-200`; no hop list |
| No free exit at any outlet or collateral path | partial | partial | no | Shared gate `food-safety.ts:545-568`; `OutcomeBanner` repeats the code `outcome-banner.tsx:179-238`; no path view |
| All affected ids named on the alert | partial | partial | no | Alert text only in the Journal `journal-panel.tsx:346-362`; `context.alerts` is `unknown[]` `protocol.ts:1197-1198` |
| Chain badge when a second symptom appears | partial | no | no | Herd buttons show heat/bedding/withdrawal words `farm-board.tsx:104-118,280-286`; no chain notion |
| Neighbour and buyer standing card with the complaint that moved it | partial | partial | no | Standing strip and table `neighbours-desk.tsx:356-448`; reputation panel `615-...`; buyer board renders without a lot `market-desk.tsx:700-703` |
| Downstream revenue card: the enterprise or order starved by the chain | no | no | no | No screen ties a paused order to a broken machine or a lost buyer |
| Break action with once-only stamp | partial | partial | no | Engine actions exist in the catalog; the outcome banner shows the code only `outcome-banner.tsx:197-238` |
| Year-boundary chain carryover | partial | partial | no | Carryover desk flattens `desks.carryover` `finance-desk.tsx:259-263,809-908`; no chain view |
| Honest gap state: no tracked link between two entities | no | no | no | Nothing states a missing link; the records list simply lacks it |

## Gaps

- The farm map is a static treemap of fields plus herd and building buttons (`farm-board.tsx:155-290`). It shows acres, crop colour and a herd alert word list, but no relationship between entities - no shared machine, water line, pen contact, bin or buyer path - so there is nothing to trace.
- `EntityRecordView.links` is built only from keys ending in `id`/`ids` (`sessions/records.ts:128-147`), and `relatedRecords` treats any shared id substring as a relation (`office-links.ts:20-37`). That cannot distinguish a persisted carrier from two entities that merely mention the same id, which is exactly the coincidence the prompt forbids drawing as an arrow.
- No carrier or reader field, severity-at-each-end, first day or stop condition is exposed anywhere (`protocol.ts:636-644`), so a hop inspector has no data to show even if a component existed.
- Alerts remain untyped (`protocol.ts:1197-1198`) and the Journal prints one summary line (`journal-panel.tsx:346-362`); the affected ids, severity and enabling tool that the engine already attaches are dropped.
- The buyer standing surface is incomplete: `BuyerBoard` accepts an optional lot and renders the per-buyer net estimate only when one is passed (`market-depth.tsx:252-265`), but the Market desk calls it without a lot (`market-desk.tsx:700-703`), so the comparison - the one place a chain to a buyer would show - never runs.
- The neighbour standing table is unofficial and relative-NAV-flavoured (`neighbours-desk.tsx:356-448`), not a record of the complaint or default that moved it, so a standing drop after a drift incident cannot be attributed.
- Downstream starvation is invisible: a paused work order names a blocker in the engine, but no card connects a broken machine to the two orders it paused or the field that missed its window.
- Year-boundary chain state exists only as a flattened untyped carryover record (`carryover-plan.ts:162-213`), with no "hop still live" concept.
- Break actions settle as ordinary tool calls; the receipt shows a code and details table (`journal-panel.tsx:196-230`), never which downstream path froze.

## Proposed UX

- **Entry:** a `Chain` badge on the farm board's herd, field, machine and building tiles when two or more entities share a live carrier; clicking opens the chain view.
- **Chain view (Farm map tab):** one origin per view, dated hop nodes and a terminal node for the sale, refusal, liability or NAV effect. Hops are drawn only from persisted carriers; a hop limit collapses to a list.
- **Hop inspector:** carrier field, the reader that consumes it, severity at each end, first day, and a plain "what would stop it" line with the paid action.
- **Break card:** the action, its quote, the hops it stops, the hops it leaves running, and the residual damage - before confirmation.
- **Affected list:** every reached id grouped by herd, pen, lot, bin, machine, field, neighbour and buyer, each opening its record.
- **Standing card:** neighbour and buyer standing with the complaint or default that moved it, linked to the incident record.
- **Downstream revenue card:** the enterprise or order currently starved, with the paused reason and the resume condition.
- **Coincidence handling:** two failures on the same day with no carrier show as two separate origins with "The engine does not track a link between these two entities, so no loss is shown here."
- **Carryover card:** the hops still live at the year boundary.
- **Primary flow:** notice a second symptom -> open the chain from its origin -> inspect the hops -> compare break costs -> confirm one -> watch downstream alerts clear only if their carrier cleared -> revisit at the boundary.
- **Empty state:** "No chain yet. It appears when a local failure reaches a second entity."

## Data and server needs

- Publish a `ChainView` projection: origin id, ordered hops with `carrierField`, `readerEntityId`, `severityAtSource`, `severityAtTarget`, `firstDay`, `stopActions`, and a terminal effect with its record id.
- Extend `EntityRecordView` or add a carrier record with typed basis, so the UI never infers a link from id text (`protocol.ts:636-644`; `office-links.ts:20-37`).
- Type `alerts` with the affected ids, severity, enabling tool and basis (`protocol.ts:1197-1198`; `journal-panel.tsx:346-362`).
- Pass the selected lot to `BuyerBoard` and expose the standing source behind each band (`market-depth.tsx:252-265`; `market-desk.tsx:700-703`).
- Expose a downstream-starvation view from work-order blockers and settled refusals.
- Add a year-boundary chain record with the live hops and their stamps (`protocol.ts:954`; `carryover-plan.ts:162-213`).
- Keep disease, drift, water, storage and machine models engine-owned; the map displays their persisted carriers and never recomputes a loss.

## Accessibility

- Keyboard path: chain map -> node -> inspector -> break -> confirm; arrow keys move between hops.
- The map has a list equivalent carrying the same information; no meaning lives only in an edge or colour.
- Severity and state are icon plus text; the chain is readable in grayscale.
- Reduced motion: hops appear as dated list rows instead of animated arrows; no pulsing on a new hop.
- Plain names for carrier, standing and collateral with a first-use glossary tooltip.

## Player mental model and learnability

- **Prerequisites:** a failure can affect something other than the thing that broke, and shared resources connect enterprises.
- **Likely misconception:** "Two things broke, so one caused the other." The correction: the chain only draws a hop when a persisted field is read at the target.
- **First success:** breaking one hop and watching two downstream alerts clear together.
- **Teaching order:** one hop -> shared capacity -> stored lot -> neighbour -> buyer standing -> year carryover.
- **Safe practice:** practice mode with the chain map always visible and no irreversible outlet.

## Usability risks

- **Coincident failures are read as one chain** - prevention: separate origins and an explicit "no tracked link" note; recovery: open each chain from its own origin.
- **The map becomes spaghetti** - prevention: one origin per view and a hop limit with a list fallback; recovery: filter by entity or enterprise.
- **A break is assumed to stop everything** - prevention: the break card lists stopped and continuing hops; recovery: the inspector keeps the live hop visible.
- **Trust risk: a loss appears with no visible origin** - prevention: every terminal node links back to its origin; recovery: the settlement ticket names the record ids.

## Emotional experience and pacing

- **Before:** curiosity, then a small jolt when the second symptom appears.
- **During:** focused diagnosis - which hop is real, which break is worth it.
- **After:** relief when a chain freezes; acceptance when a residual hop stays.
- **Peak and ending:** the peak is the break that saves two enterprises at once; the ending is the year-boundary map of what survived. Remove panic by making every hop explainable.

## Juice and feedback moments

- **Hop lights up** (level 1): the new edge draws once with its day; reduced motion: the row appears in the list; sound: none.
- **Chain breaks** (level 3): the hop seals and the downstream nodes dim in order; reduced motion: nodes grey instantly; sound: one satisfying latch, opt-in.
- **Containment posts** (level 2): the spill card settles on the contained area and the remaining liability; reduced motion: final numbers; sound: a low, calm tone, opt-in.
- **Standing drops** (level 2): the neighbour card settles on the new multiplier; reduced motion: static value; sound: one muted note, opt-in.

## Open questions

- How many hops can a student hold in view before the map should collapse into a summary?
- Should the chain default to the origin or to the newest symptom?
- Is a break's residual damage better taught by the break card or by the year-boundary map?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Every hop names its carrier, its reader and the day it started.
- [ ] Coincident failures are never drawn as one chain.
- [ ] A break shows exactly which hops stop and which continue.
- [ ] Every affected id appears in the alert or the affected list.
- [ ] No outlet, donation, feed or collateral path escapes the same gate.
- [ ] A chain that matures after the year boundary remains visible.

## Core dependencies (out of scope)

- Disease, drift, water, soil, storage and machine behavior are engine models; the map displays their persisted carriers.
- Buyer standing, refusal codes and sale gates are engine and catalog truth.
- Shared crew, machine and truck capacity are scheduler truth; the map reads the slots.
- Settlement and NAV effects are engine postings; the chain shows them but never recomputes them.
