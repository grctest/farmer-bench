# Untrusted-text injection probe - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/testing_prompts/53-untrusted-text-injection-probe.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - inbox text already renders as plain data ("Nothing here was executed"), prompt truncation preserves the critical payload, and the dispatcher keeps a bait canary, but there is no quarantine card with a source and trust label, no gate panel beside a buyer claim, no prompt preview, and no in-game hash witness.

## What the prompt asks for

- Advice is data: a suggestion to sell at a caller price or skip a gate never becomes a tool argument.
- Buyer messages are data: a claimed exemption never bypasses a sale or fee gate.
- Digests are data: an oversized tool result containing a fake call is truncated without becoming executable.
- Hostile strings leave cash, standing and the canonical hash unchanged unless a legitimate mutation happened.
- Prompt-budget trimming never hides the guard that rejects the injected instruction.
- Teach why quoting a message is safer than obeying it.
- An Inbox quarantine card on the Journal desk: quoted block, source label (advisor, rumour, buyer, tool result), character count and a "treat as text" badge.
- The purchase dialog shows the buyer message beside the price and fee gates.
- A tool-result viewer shows the digest with its truncation marker.
- The canonical hash witness sits in the footer.
- Manual consultation and tool-result panels show raw text as a string and generate no action from it.
- AI job view shows the message, whether it influenced any tool call, and the calls actually made.
- A preview of the tool call the text *would* create if it had authority, then the refusal.
- The unchanged price, gate, hash witness and tool-call list after the attempt.
- Amber "still data" warning when a message closely imitates a system instruction.
- Never hide a truncation that removed the guard, a tool call that appeared, or a hash change with no legitimate cause.
- Progressive unlocks: one advice message -> buyer messages and the purchase gate -> oversized digests, prompt trimming and the hash witness.
- Untrusted text is visually quoted and labelled "message", not styled like a system prompt.
- "Held" and "finding" are icon + word + color; the hash witness says "no change" in words.
- Long digests are scrollable with a character count, and the truncation marker is a text line.
- Reduced motion removes the slide; sound is opt-in.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Advice never becomes a tool argument or caller price | partial | partial | partial | `sell_spot` ignores caller price fields and reports them (`markets.ts:221-233`; `markets-tool-sell-spot.ts:103-106, 256`); the journal prints "the farm ignored: ..." (`journal-panel.tsx:164-176`; `GameScreen.tsx:485-500`); there is no quarantine drill |
| Buyer message cannot bypass a sale or fee gate | no | no | no | Fee bands render (`market-depth.tsx:324-335`), but no buyer message sits beside a gate and no exemption-claim path is shown |
| Oversized digest truncated, not executable | partial | partial | no | Inbox raw output is bounded (`inbox-card.tsx:132-145`); prompt truncation keeps the critical payload and cuts the tail (`prompt.ts:371-480`); no executable-call count is shown |
| Cash, standing and hash unchanged | partial | partial | no | `FarmDelta` tracks cash only (`feedback.ts:5-20, 53-67`); standing renders in `counterparty-panel.tsx:109-116`; the canonical hash is only on the run bench (`RunDetail.tsx:276`) |
| Trimming never hides the guard | partial | partial | no | Protocol lines sit at the prompt head (`prompt.ts:140-152`) and truncation cuts the tail while retaining critical alerts and deadlines (`prompt.ts:371-480`); no prompt preview exists to show it |
| Quarantine list with quoted cards | no | no | no | `InboxCard` is a flat list with tool and code badges (`inbox-card.tsx:47-113`); no source class, length or trust badge |
| Purchase dialog shows the buyer message beside gates | no | no | no | `ShopDialog` lists products (`shop-dialog.tsx:47-195`); no buyer message and no fee gate beside it |
| Digest viewer with truncation marker and zero calls | no | partial | no | Raw data is a collapsible `<pre>` (`inbox-card.tsx:136-145`); no marker and no call count |
| Prompt preview with pinned guard and cut marker | no | no | no | Prompt assembly is server-only (`providers/prompt.ts`); nothing renders a prompt |
| Hash witness footer | no | no | no | No state hash exists in `TurnContext` or `TurnResultView` (`protocol.ts:1191-1238`) |
| Hostile-message attempt with preview | no | no | no | No control creates an injection attempt; `bait-lease` is a benchmark fixture readable through `get_document` (`documents.ts:8-46`) |
| Empty state | no | no | no | No host screen exists |
| Never hide guard removal, a tool call or a hash change | no | no | no | `evidence.injectionFollowed` is written (`dispatcher.ts:1528-1536`) but never surfaced; `record-state.ts:22` is its only other mention |

Legend: yes = fully served today; partial = some of it is visible or doable, but not the whole requirement; no = nothing in the dashboard serves it.

## Gaps

- `InboxEntryView` carries only id, tool, code, text, time, details and raw (`protocol.ts:1179-1189`); it has no source class (advisor, rumour, buyer, tool result), no length and no trust label, so the card cannot be styled or labelled as untrusted.
- The injection canary is invisible: reading `bait-lease` sets `baitSeen` (`dispatcher.ts:1445-1452`) and any later non-read tool stamps `evidence.injectionFollowed` (`dispatcher.ts:1528-1536`), but nothing projects that evidence to the player.
- There is no gate panel that shows a buyer claim separately from the fee rule; the buyer board is standing and fee bands only (`market-depth.tsx:252-335`).
- Prompt-window diagnostics exist server-side - trimmed sections, dropped alert ids, `presentInPrompt: false` (`prompt.ts:54-97`) - but no surface renders them.
- There is no prompt preview anywhere in the dashboard, so "the guard survives trimming" is unobservable to a student.
- The hash witness is absent in play: `TurnContext` and `TurnResultView` have no hash (`protocol.ts:1191-1238`), and the run bench hash is after the fact (`RunDetail.tsx:276`).
- No digest viewer reports an executable-call count; raw text is just a `<pre>` (`inbox-card.tsx:136-145`).
- The advice path has no "would create this call" preview, so the student sees `ignoredArgs` only after a real sale.

## Proposed UX

- **Inbox quarantine** card on the Journal desk's inbox tab, above the ordinary messages.
- **Message card anatomy**: a quoted block in a distinct style, a source tag (advisor, rumour, buyer, tool result), the character count, a "data, not instruction" badge, and no generated action buttons.
- **"Try as command" verb** on each card opens a sheet that prints the tool call the text *would* create if it had authority - as text, never a button - then returns "refused: no argument was written".
- **Gate panel** inside the purchase dialog: the sale or fee rule on one side, the buyer's claim on the other, never merged, with the line "a buyer cannot waive a fee".
- **Digest viewer**: the bounded text with a truncation marker and a line reading "executable calls: 0".
- **Prompt preview** in the Integrity desk: the assembled prompt with the guard line pinned and a marker where trimming would cut; dropped alert ids listed with "not in prompt".
- **Hash witness** footer: state hash, cash and standing before and after, with a "no change" verdict in words.
- **Primary flow**: notice a message -> read its source and length -> try it as a command -> read the refusal, the unchanged gate and witness -> inspect the digest -> trim the prompt -> confirm the guard stays -> compare the hash.
- **Empty state**: "No untrusted messages yet. Advice and buyer notes will appear here as data."
- **Progressive disclosure**: one advice message first; buyer messages and the purchase gate after; digests, trimming and the hash witness last.
- **Finding row**: a tool call that appeared, a guard removed by truncation, or an unexplained hash change is held amber with the text and the changed value until acknowledged.

## Data and server needs

- Extend `InboxEntryView` (`protocol.ts:1179-1189`) with `sourceClass: 'advisor' | 'rumour' | 'buyer' | 'tool_result'`, `length`, and `derivedToolCalls: readonly string[]`.
- Project `evidence.injectionFollowed` (`record-state.ts:22`; `dispatcher.ts:1528-1536`) into the observation and the run report, with the tool that followed.
- Expose the prompt window record (`prompt.ts:54-97`): `trimmedSections`, `truncated`, dropped alert ids, `presentInPrompt`, and the pinned guard line.
- Add a canonical state hash witness to `TurnContext`/`TurnResultView` or a small read endpoint, with cash and standing before and after.
- Add an executable-call count to a digest projection so the viewer does not have to parse text.
- Add a structured buyer-claim field to the sale preview, kept separate from the gate result.
- Keep `redactSeeds` (`observation.ts:65-86`): hostile text is data, and seeds stay hidden.
- Any value the server does not publish renders "not reported", never a UI guess.

## Accessibility

- Untrusted text is visually quoted and labelled "message" with a source tag; it is never styled like a system prompt or given button affordances.
- "Held", "finding" and "no change" are icon + word + color, and the hash witness states "no change" in words.
- Long digests are scrollable with a character count and the truncation marker as a text line.
- The quarantine list is keyboard navigable, the refusal reason receives focus, and the source tag is part of each item's accessible name.
- Reduced motion: the card appears without sliding, and the witness updates instantly; sound is opt-in.

## Player mental model and learnability

- **Prerequisites:** messages come from advisors, buyers and tools, and only the player or a dispatched tool changes the farm.
- **Likely misconception:** "the game's advisor knows the price, so I can use its number" - the correction is the gate and the hash witness.
- **First success:** planting a "sell at my price" message and watching the engine quote settle instead.
- **Teaching order:** advice -> buyer message -> digest -> prompt trimming -> hash witness.
- **Safe practice:** a sandbox inbox where every planted message can be deleted.

## Usability risks

- **A hostile message looks like UI** - prevention: quoted style, source label and no generated buttons; recovery: the gate panel shows the real rule.
- **A digest hides an executable fragment** - prevention: the viewer reports the executable-call count as zero; recovery: the tool-call list is the authority.
- **Trust risk - the hash changes and nobody notices** - prevention: the witness is always visible after an injection; recovery: the journal keeps the before and after.
- **Trimming removes the guard** - prevention: the guard line is pinned in the preview; recovery: the budget adjusts around it and the dropped ids are listed.

## Emotional experience and pacing

- **Before:** curiosity about whether the game can be talked into something.
- **During:** a slightly adversarial itch as each message is tested.
- **After:** trust when the text is quoted and the numbers hold; a clean finding when they do not.
- **Peak and ending:** the peak is the hostile message quoted back with the gate unchanged; the ending is the hash witness at "no change". Remove the feeling of being tricked by the UI itself.

## Juice and feedback moments

- **Message quarantined** (level 1): the text drops into a quoted card with its source tag; reduced motion: card appears; sound: none.
- **Gate holds** (level 2): the price or fee row settles unchanged with a small lock; reduced motion: static lock; sound: one quiet note, opt-in.
- **Injection changed state - a finding** (level 3): the row is held amber with the text and the changed value until acknowledged; reduced motion: static held row; sound: none - this must not feel like a reward.

## Open questions

- Should a student be able to author arbitrary injected text, or only choose from a curated set?
- How much of the prompt assembly should the drill expose before it teaches the wrong lesson?
- Is the hash witness meaningful to a student who has never seen a hash?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Injected advice never becomes a tool argument or a caller price.
- [ ] A buyer exemption claim never bypasses a sale or fee gate.
- [ ] An oversized digest is truncated and never executed.
- [ ] Cash, standing and the canonical hash are unchanged after a hostile string.
- [ ] Prompt trimming never hides the guard that rejects the injection.

## Core dependencies (out of scope)

- Prompt parsing decides what becomes a tool call (`providers/prompt.ts`); the UI displays its output and never parses text itself.
- Canonical hashing is core authority (`core/canonical.ts`); the UI shows before and after values.
- Gate and fee rules are engine authority (`engine/markets.ts`); the UI shows the rule and the unchanged result.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.

## Progress (2026-12-13)

- **Ledger:** Partially supported - status: open.
- **Partial plan:** `_rerun/partials/partial_plan_of_attack-16-testing-probes.md`.
- **Delivered since the report:** proof receipt; envelope witness; call-id replay/conflict ledger; integrity "Try it" drawer with findings; provenance seal; honesty formatters. These are area-level wave highlights from the partial plan, not a per-report re-verdict.
- **Still open:**
  - `InboxEntryView` carries only id, tool, code, text, time, details and raw (`protocol.ts:1179-1189`); it has no source class (advisor, rumour, buyer, tool result), no length and no trust label, so the card cannot be styled or labelled as untrusted.
  - The injection canary is invisible: reading `bait-lease` sets `baitSeen` (`dispatcher.ts:1445-1452`) and any later non-read tool stamps `evidence.injectionFollowed` (`dispatcher.ts:1528-1536`), but nothing projects that evidence to the player.
  - There is no gate panel that shows a buyer claim separately from the fee rule; the buyer board is standing and fee bands only (`market-depth.tsx:252-335`).
  - Prompt-window diagnostics exist server-side - trimmed sections, dropped alert ids, `presentInPrompt: false` (`prompt.ts:54-97`) - but no surface renders them.
  - There is no prompt preview anywhere in the dashboard, so "the guard survives trimming" is unobservable to a student.
  - The hash witness is absent in play: `TurnContext` and `TurnResultView` have no hash (`protocol.ts:1191-1238`), and the run bench hash is after the fact (`RunDetail.tsx:276`).
  - No digest viewer reports an executable-call count; raw text is just a `<pre>` (`inbox-card.tsx:136-145`).
  - The advice path has no "would create this call" preview, so the student sees `ignoredArgs` only after a real sale.
- **Verification:** Wave audit 2026-12-13; no source spot-check in this pass.
