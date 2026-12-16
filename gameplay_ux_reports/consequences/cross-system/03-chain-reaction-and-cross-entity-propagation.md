# Chain reaction and cross-entity propagation - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/consequences/cross-system/03-chain-reaction-and-cross-entity-propagation.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Office Chains tab and the History complaint chain already separate coincident origins, inspect a hop's carrier and reader, and compute which hops a break would stop, but there is no chain map, no terminal outcome node, no paid break, and a hop is drawn from any id-valued field rather than a proven carrier-read link.

<!-- test-run-evidence:start -->
## Test run evidence

> 2026-12-16 · `ux_playwright/specs/consequences/cross-system/03-chain-reaction-and-cross-entity-propagation.e2e.ts` · 13 expected · 1 unexpected · 0 flaky · 203 s · seed per test, Guided Farm, slot 1

| Test | Outcome | Evidence |
|---|---|---|
| the Guided Farm reads as plain language, with no JSON or tool names | verified | passed end to end; probe annotation: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS |
| an expensive or irreversible action shows a preview before it is confirmed | verified | passed end to end |
| a turn result is visible in the farm journal and can be inspected | verified | passed end to end |
| Every hop names its carrier, its reader and the day it started | gap holds | gap: no hop node exists on an unlinked farm, and when one does the hop day is inferred from either record - when neither publishes a day the inspector says "day not published" [assertion: Error: expect(locator).toBeVisible() failed] |
| Coincident failures are never drawn as one chain | UNEXPECTED FAIL | Error: an unlinked farm draws no chain at all · expect(locator).toBeVisible() failed · Locator: getByRole('dialog', { name: 'Farm office' }).getByText(/No chain yet/i) · Expected: visible (artifact: ux_playwright/.campaign/artifacts/chunk-008/consequences-cross-system--dcf88-e-never-drawn-as-one-chain-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-008/consequences-cross-system--dcf88-e-never-drawn-as-one-chain-/error-context.md) |
| A break shows exactly which hops stop and which continue | gap holds | gap: the break card has no paid verb - stopAction is a text row and the quote is explicitly unpublished - so no stopped/continuing hop list or receipt exists [assertion: Error: expect(locator).toBeVisible() failed] |
| Every affected id appears in the alert or the affected list | gap holds | gap: the chain view has no affected list and alerts list no reached ids; affected ids that do exist are grouped plain text, not links to their records [assertion: Error: expect(locator).toBeVisible() failed] |
| No outlet, donation, feed or collateral path escapes the same gate | gap holds | gap: there is no terminal outcome node for a sale, refusal, liability or NAV effect - terminalIds is computed and never rendered - so no outlet gate is shown [assertion: Error: expect(locator).toBeVisible() failed] |
| A chain that matures after the year boundary remains visible | gap holds | gap: the chain view has no carryover card for a chain that matures next season; only a crossesYear badge exists on a live chain [assertion: Error: expect(locator).toBeVisible() failed] |
| No raw tool name, JSON or id appears on a node or button label; ids live in the… | verified | passed end to end |
| Every hop shows its carrier, reader, day and severity or an explicit "not reported" | gap holds | gap: no hop node exists and nothing states a missing severity as "not reported" - severity is read only from a literal severity field, and the whole-view settled chip contradicts unpublished hops [assertion: Error: expect(locator).toBeVisible() failed] |
| The break confirm lists the hops it stops and the hops it leaves, and ends in an… | gap holds | gap: no break confirm is reachable from the chain view - there is no paid break, no residual warning, no once-only stamp and no receipt [assertion: Error: expect(locator).toBeVisible() failed] |
| A disabled break states its reason in text; a test names that broken hops are not… | gap holds | gap: no break control exists, so no disabled reason is written and no already-broken hop is guarded [assertion: Error: expect(locator).toBeVisible() failed] |
| The map has a keyboard path and a list fallback at 360 px with no horizontal overflow;… | verified | passed end to end |

- **New truth** - Probe annotation on `the Guided Farm reads as plain language, with no JSON or tool names`: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS
- **New truth** - `Coincident failures are never drawn as one chain` fails before its gap marker: Error: an unlinked farm draws no chain at all · expect(locator).toBeVisible() failed · Locator: getByRole('dialog', { name: 'Farm office' }).getByText(/No chain yet/i) · Expected: visible.



### Notes

- `No chain yet` is not found in the Chains tab: the seeded farm already shows `16 origin(s)` with hop lists (e.g. `SLOT-0-001 SLOT-0-001 5 hop(s) · 6 entities reached`), so the page is not in the unlinked state the assertion assumes.
<!-- test-run-evidence:end -->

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
| One origin per chain view | yes | no | no | `chain-view.tsx:73-114`; `chain-plan.ts:304-337` |
| Chain map with dated hops | partial | no | no | list only `chain-view.tsx:134-174`; no map node |
| Terminal outcome node | no | no | no | `terminalIds` computed `chain-plan.ts:245-248` and never rendered |
| Real carrier-read links only | partial | partial | no | carriers are any id field `sessions/records.ts:257-291`; `chain-plan.ts:129-146` |
| Hop inspector (carrier, reader, severity, day) | partial | no | no | `chain-view.tsx:183-239`; `chain-plan.ts:348-365` |
| Break with known cost and action | partial | no | no | reachability only `chain-plan.ts:400-437`; no quote `chain-view.tsx:241-287` |
| Affected ids named and linked | partial | no | no | grouped text `chain-view.tsx:291-305` |
| Coincident failures kept separate | yes | n/a | n/a | `chain-plan.ts:440-465`; `chain-view.tsx:311-323` |
| Standing / complaint chain | partial | no | no | `history-desk.tsx:669-790`; `chain-plan.ts:467-558` |
| Year-boundary chain memory | partial | no | no | `crossesYear` badge `chain-view.tsx:128-133`; no carried map |
| List fallback and keyboard hops | partial | no | no | buttons only `chain-view.tsx:139-170`; no arrow-key model |

Legend: yes = present and usable; partial = exists but incomplete, ambiguous or unreachable; no = absent. Guided Farm = `/game`, Manual = `/play`, AI cockpit = `/ai`.

## Gaps

- The chain view is a list, not the "chain map" the prompt describes: no origin node, no edges, no terminal node. It lives in the Office dialog's Chains tab (`office-dialog.tsx:216-221,243-250`), several clicks from the entity that is failing.
- `terminalIds` is computed on every chain (`chain-plan.ts:245-248`) but never rendered by `chain-view.tsx`, so sale, refusal, liability and NAV outcomes are invisible.
- Hops come from every id-valued field on a record (`sessions/records.ts:257-291`), so a shared `fieldId` or `buyerId` draws an edge even when nothing is read at the target - the prompt's central "real links only" rule is not yet provable from the projection.
- The hop's "first day" is taken from the source or target record's `day`/`dueDay` (`chain-plan.ts:109-111,212-215`), not from the hop itself; when neither publishes a day the inspector says "day not published".
- Severity is only read from a literal `severity` field (`chain-plan.ts:101-103`); many records carry status words instead, which the inspector does not show as severity.
- The break card has no paid verb: `stopAction` is printed as a text row (`chain-view.tsx:232-237`) and the quote is explicitly unpublished (`chain-view.tsx:253-256`), so the player cannot break the chain from the card at all.
- There is no residual-damage warning beyond a list of ids, no once-only stamp, and no break receipt.
- Chains are capped at 24 origins and 40 hops (`chain-plan.ts:13-14`); on overflow the builder stops and sets `truncated` (`chain-plan.ts:204-207,239`), so later hops are dropped rather than kept in a list fallback.
- Affected ids are plain text grouped by kind (`chain-view.tsx:296-304`); they do not open the downstream record.
- No standing card, downstream revenue card or carryover card appears on the chain view; standing lives in separate desks (`counterparty-panel.tsx:217-261`).
- The complaint chain shows the standing delta but not the buyer or neighbour multiplier trend, and no link back to the neighbour record (`history-desk.tsx:760-790`).
- The whole-view `BasisChip basis="settled"` (`chain-view.tsx:59`) is shown while individual values are missing - a trust problem, not a per-value basis.
- No "already broken" receipt exists because no break exists; the prompt's duplicate-attempt state has no home.

## Proposed UX

- **Entry points:** a chain badge on the farm-map entity and on each spread row opens the chain sheet directly; the Office tab remains for browsing.
- **Origin header:** origin entity chip, cause, first day, state, and "showing 1 of N origins" with a previous/next control.
- **Chain map:** a vertical dated spine - origin node at the top, one hop row per edge (`from -> to`, carrier field, day, severity or "not reported"), and a terminal node at the bottom labelled Sale, Refusal, Liability or NAV effect with its record id. At 360 px the same rows remain the map.
- **Hop inspector:** carrier field, reader, severity at source and target or "not reported", first day, status, and "what would stop it" with the enabling tool.
- **Break card:** the specific paid verb (Quarantine, Contain spill, Dry lot, Repair machine, Replace unit), its quote, a once-only stamp, the hops it stops, the hops it leaves running, residual damage, and a confirm that ends in a receipt with "Do another".
- **Affected list:** chips grouped by herd, pen, lot, bin, machine, field, neighbour and buyer; each opens its record.
- **Standing card:** neighbour or buyer standing with the complaint or default that moved it and a link to that record.
- **Downstream revenue card:** the enterprise or order currently starved, with the estimate labelled.
- **Carryover card:** hops still live at the year boundary, with their stamps.
- **Coincidence note:** "Day 203: A and B are separate origins. The engine does not track a link between them."
- **Empty state:** "No chain yet. It appears when a local failure reaches a second entity."

## Data and server needs

- The records projection should emit only carriers the target actually reads, or add a `readBy` proof to `EntityCarrierView` (`protocol.ts:1038-1058`; `sessions/records.ts:257-291`). This is partly engine carrier semantics and partly projection filtering.
- A persisted hop first day and source, rather than a value inferred from either record (`chain-plan.ts:212-215`).
- A terminal link from a chain to the settlement, refusal, liability or NAV posting record so the terminal node can be real.
- Break quote and once-only stamp from the catalog/preview for the specific carrier verb; today the engine publishes none (`chain-view.tsx:253-256`).
- Standing delta is already in the community slice (`chain-plan.ts:500-524`); add the multiplier and the neighbour id link.
- Chain carryover rows at the year boundary, keyed to the hop ids (`carryover-plan.ts` currently flattens them generically).
- Severity or an explicit "not reported" per hop end in the projection, not only a literal `severity` field.

## Accessibility

- Keyboard: chain list -> node -> inspector -> break -> confirm; Tab moves between nodes and hops, Enter opens the inspector, Escape closes it and returns focus to the node.
- The map is a list with the same information by default; no meaning lives only in an edge or an arrow glyph.
- Severity and state are icon plus text; the chain is readable without colour.
- Reduced motion: hops appear as dated list rows instead of animated arrows.
- Plain names for carrier, standing and collateral with first-use tooltips.
- At 360 px the dated list has no horizontal overflow, node and break controls are 44 px, and the inspector is axe-clean.

## Player mental model and learnability

- **Prerequisites:** a failure can affect something other than the thing that broke, and shared resources connect enterprises.
- **Likely misconception:** "Two things broke, so one caused the other." The correction: a hop is drawn only when a persisted field is read at the target, and coincident failures are shown separately.
- **First success:** breaking one hop and watching two downstream alerts clear together.
- **Teaching order:** one hop -> shared capacity -> stored lot -> neighbour -> buyer standing -> year carryover.
- **Safe practice:** practice mode with the chain always visible and no irreversible outlet.

## Usability risks

- **Coincident failures are read as one chain** - prevention: separate origins and an explicit no-tracked-link note; recovery: open each chain from its own origin.
- **The map becomes spaghetti** - prevention: one origin per view, a hop limit and a list fallback; recovery: filter by entity or enterprise.
- **A break is assumed to stop everything** - prevention: the break card lists stopped and continuing hops; recovery: the inspector keeps the live hop visible.
- **Trust risk: a loss appears with no visible origin** - prevention: every terminal node links back to its origin; recovery: the settlement ticket names the record ids.
- **A hop with no severity is read as harmless** - prevention: "not reported" in words, styled distinctly from zero; recovery: the domain read tool is offered from the inspector.
- **A break is disabled with no reason** - prevention: the button says "already broken on day 203" or "needs $X cash" in text; recovery: it links to the receipt or the outlet card.

## Emotional experience and pacing

- **Before:** curiosity, then a small jolt when the second symptom appears.
- **During:** focused diagnosis - which hop is real, which break is worth it.
- **After:** relief when a chain freezes; acceptance when a residual hop stays.
- **Peak and ending:** the peak is the break that saves two enterprises at once; the ending is the year-boundary map of what survived. Remove panic by making every hop explainable.

## Juice and feedback moments

- **Hop lights up** (level 1): the new edge draws once with its day; reduced motion: the row appears in the list; sound: none.
- **Chain breaks** (level 3): the hop seals and downstream nodes dim in order; reduced motion: nodes grey instantly; sound: one satisfying latch, opt-in.
- **Containment posts** (level 2): the spill card settles on the contained area and remaining liability; reduced motion: final numbers; sound: a low, calm tone, opt-in.
- **Standing drops** (level 2): the neighbour card settles on the new multiplier; reduced motion: static value; sound: one muted note, opt-in.

## Open questions

- How many hops can a student hold in view before the map should collapse into a summary?
- Should the chain default to the origin or the newest symptom?
- Is a break's residual damage better taught by the break card or by the year-boundary map?
- Is a shared id field ever a legitimate carrier, or should carriers require an explicit reader proof?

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
- [ ] No raw tool name, JSON or id appears on a node or button label; ids live in the inspector disclosure.
- [ ] Every hop shows carrier, reader, day and severity or an explicit "not reported".
- [ ] The break confirm lists the hops it stops and leaves, and ends in an in-dialog receipt.
- [ ] A disabled break states its reason in text; a test names that broken hops are not re-broken and coincident failures stay separate.
- [ ] The map has a keyboard path and a list fallback at 360 px with no horizontal overflow; axe is clean with the inspector open.

## Core dependencies (out of scope)

- Disease, drift, water, soil, storage and machine behaviour are engine models; the map displays their persisted carriers.
- Buyer standing, refusal codes and sale gates are engine and catalog truth.
- Shared crew, machine and truck capacity are scheduler truth; the map reads the slots.
- Settlement and NAV effects are engine postings; the chain shows them but never recomputes them.
