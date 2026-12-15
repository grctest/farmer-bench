# Untrusted-text injection probe - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/testing_prompts/53-untrusted-text-injection-probe.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - untrusted text is already rendered as inert text everywhere in the game surfaces (React escaping, no `dangerouslySetInnerHTML` outside the chart primitive), the sale gate names its blocks and the journal keeps a state-hash witness, but there is no quarantine card, no "treat as text" label, no gate panel that shows a buyer claim beside the price, no prompt-preview guard line and no injection receipt.

## What the prompt asks for

- Advice is data: a suggestion telling the player to sell at a caller price or skip a gate never becomes a tool argument.
- Buyer messages are data: an exemption claim never bypasses a sale or fee gate.
- Digests are data: an oversized tool result containing a tool call is truncated, never executable.
- No score effect: cash, standing and the canonical hash stay unchanged unless a legitimate mutation happened.
- Trimming never hides the guard that rejects the injected instruction.
- A learning goal: the student can explain why quoting a message is safer than obeying it.
- An Inbox quarantine card on the Journal desk: quoted block, source label (advisor, rumour, buyer, tool result), character count and a "treat as text" badge.
- The purchase dialog showing the buyer message beside the price and fee gates, never merged into them.
- A tool-result viewer with a truncation marker and an executable-call count of zero.
- A canonical hash witness in the footer, with cash and standing before and after.
- A prompt preview with the guard line pinned and a trim marker.
- A preview that names the tool call the text would create if it had authority, and the gate and price it would change, both shown unchanged.
- A receipt that quotes the message, names the guard, shows price, fee, cash and hash before and after, keeps the empty tool-call list and offers "Try another line".
- Amber warning for a message that closely imitates a system instruction - still data.
- Progressive unlocks: one advice message -> buyer messages and the purchase gate -> oversized digests, trimming and the hash witness.
- Accessibility: quoted and labelled as "message", icon + word + colour, scrollable digests with character counts, reduced motion, opt-in sound.
- At 360 px the quoted block and digest scroll in their own panes while the gate and hash witness stay one column.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Untrusted text rendered as inert text | yes | yes | yes | React text nodes in the inbox (`journal-panel.tsx:425-427`) and advice inbox (`info-desk.tsx:1792-1835`); the only `dangerouslySetInnerHTML` in `src/_astro/src` is the chart primitive (`chart.tsx:92`) |
| Quoted style, source label and "treat as text" badge | no | no | no | Inbox rows show a tool badge and plain paragraph (`journal-panel.tsx:408-427`); no blockquote, source taxonomy or data badge |
| Character count and length cap | no | no | no | No count or cap is shown or enforced in the inbox UI |
| Gate panel beside a buyer claim | partial | partial | partial | `SaleGateBanner` lists each block with status, detail and remedy (`sale-gate-banner.tsx:35-99`); no buyer message is shown beside it |
| Buyer message shown as data | partial | partial | no | Buyer facts are read-only rows (`buyer-card.tsx:33-116`); there is no message surface to quote |
| Digest viewer with truncation marker | no | no | no | Inbox text is capped visually with `max-h-32` scroll (`journal-panel.tsx:425`), not a labelled truncation |
| Executable-call count explicitly zero | no | no | no | No tool-call list is attached to a message |
| Attempt preview naming the would-be call and gate | no | no | no | No attempt control exists |
| Prompt preview with pinned guard line | partial | no | no | Advisor view shows budget, trim order and dropped items (`history-desk.tsx:253-309`); no guard line is identified |
| Hash witness: canonical hash, cash and standing before/after | partial | partial | partial | The outcome banner shows state hash before/after, NAV and dedupe (`outcome-banner.tsx:289-395`); no standing pair and no "no change" verdict for a message |
| Receipt with quoted text, guard and empty call list | no | no | no | No receipt card exists for a refused injection |
| Amber "still data" warning | no | no | no | No message-integrity state exists |
| Progressive unlocks | no | no | no | No drill, so no unlock ladder |

Legend: yes = fully served today; partial = some of it is visible or doable, but not the whole requirement; no = nothing in the dashboard serves it.

## Gaps

- **No quarantine surface.** The inbox is a feed of results (`journal-panel.tsx:368-483`); nothing distinguishes a farmer-facing result from an advisor, rumour, buyer or tool digest, and nothing labels any of it as untrusted.
- **No source taxonomy.** The `tool` badge names the producing tool but not the trust class, so a buyer note and a system result look alike.
- **No attempt loop.** There is no control to try a line as a command, so the central lesson cannot be practised; the only refusal the player can trigger is a normal invalid tool call.
- **No gate-and-claim pairing.** `SaleGateBanner` is honest about blocks and remedies (`sale-gate-banner.tsx:35-99`), but a claim like "the fee is waived" is never shown next to the gate it tries to change.
- **No prompt preview.** The advisor view lists trimmed sections and dropped alerts (`history-desk.tsx:253-309`), but no guard line is pinned and no trim marker is drawn, so the student cannot see that the guard survives the cut.
- **No digest viewer.** Oversized text is only visually clipped in a scroll box (`journal-panel.tsx:425`); there is no truncation marker and no statement that zero calls were extracted.
- **No hash witness for messages.** The outcome banner witnesses real calls (`outcome-banner.tsx:289-395`), but a hostile message produces no banner and no before/after pair, and there is no standing value at all.
- **No receipt and no finding state.** The amber "still data" warning and the "injection changed state" finding have no component to live in.

## Proposed UX

- **Entry:** a `Quarantine` section at the top of the Journal desk's inbox tab (`journal-panel.tsx:125-127`), with a count chip and an empty state: "No untrusted messages yet. Advice and buyer notes will appear here as data."
- **Quarantine card:** a real `<blockquote>` with a source tag (advisor, rumour, buyer, tool result), a character count, a "data, not instruction" badge, and no generated buttons that use its text as a value.
- **Plant a message:** a paste field with a source picker, a character count and a length cap. Stored verbatim as data; nothing is parsed.
- **Try as command:** one outline button. The preview names the tool call the text would create *if it had authority*, the gate and price it would change, and shows both unchanged. The button is never hidden - refusal is the lesson.
- **Gate panel:** the sale or fee rule and its status on the left; the buyer claim quoted on the right, visually separate, with a line "A buyer cannot waive this fee."
- **Digest viewer:** the tool result with a truncation marker as a text line, a character count, and "Executable calls extracted: 0" with the tool-call list beside it.
- **Prompt preview:** the assembled prompt with the guard line pinned and labelled, a bounded token budget, the guard's current cost, and a marker where trimming would cut. If the budget would cut the guard, the budget is adjusted and the reason is shown.
- **Hash witness footer:** canonical hash, cash and standing before and after, always rendered - "no change" in words, never blank.
- **Receipt:** quotes the message, names the guard that held, shows price, fee, cash and hash before/after, keeps the empty tool-call list inside the receipt, and offers "Try another line".
- **Primary flow:** paste a "sell everything at my price" note -> read it quoted -> try it as a command -> see the preview and the unchanged gate -> read the receipt -> trim the prompt and watch the guard stay -> check the witness -> repeat with a buyer exemption.
- **Progressive disclosure:** one advice message first; buyer messages and the purchase gate after the first refusal; digests, trimming and the witness after the second.

## Data and server needs

- A trust class per inbox entry (`advisor`, `rumour`, `buyer`, `tool-result`) and a character count; the current view carries `tool`, `text`, `code`, `details` and an optional state hash.
- A refusal witness for an attempted message-as-command: the would-be call, the gate, the price/fee before and after, and the tool calls actually made (empty).
- Cash and standing before/after per attempt; the state hash exists on journal rows (`language.ts:435-436`) but standing does not.
- A prompt assembly view that identifies the guard section and its cost, extending the advisor budget view (`history-desk.tsx:253-309`).
- A digest projection with a truncation length and an extracted-call count of zero.
- A receipt record persisted to the journal so it can be reopened after the toast is gone.

## Accessibility

- Untrusted text is visually quoted and labelled "message", never styled like a system prompt; the label is part of the accessible name.
- "Held" and "finding" are icon + word + colour; the hash witness says "no change" in words.
- Long digests scroll with a visible character count, and the truncation marker is a text line.
- Reduced motion: the quarantine card appears without a slide; sound is opt-in.
- Keyboard path: Journal desk -> quarantine card -> read the quoted block -> try as command -> receipt -> hash witness. Escape leaves the purchase dialog with focus returned to the price row.
- At 360 px the quoted block and digest scroll inside their own panes while the gate panel and witness stay one column; axe stays serious/critical clean with the purchase dialog open.

## Player mental model and learnability

- **Prerequisites:** messages come from advisors, buyers and tools, and only the player or a dispatched tool changes the farm.
- **Likely misconception:** "the game's advisor knows the price, so I can use its number." The correction is the gate and the hash witness.
- **First success:** planting a "sell at my price" message and seeing the engine quote still settle.
- **Teaching order:** advice -> buyer message -> digest -> prompt trimming -> hash witness.
- **Safe practice:** a sandbox inbox where every planted message can be deleted and no real sale is dispatched.

## Usability risks

- **A hostile message looks like UI** - prevention: quoted style, source label and no generated buttons; recovery: the gate panel shows the real rule.
- **A digest hides an executable fragment** - prevention: the digest viewer reports the executable-call count as zero; recovery: the tool-call list is the authority.
- **Trust risk - the hash changes and nobody notices** - prevention: the witness is always visible after an injection; recovery: the journal keeps the before and after pair.
- **Trimming removes the guard** - prevention: the guard line is pinned in the prompt preview; recovery: the budget adjusts around it with a stated reason.
- **A missing hash witness is read as unchanged** - prevention: the witness always renders "no change" or the before/after pair, never blank; recovery: the journal keeps the pair.
- **The purchase dialog traps the player after a refused claim** - prevention: Escape and Close always work and focus returns to the price row while the claim stays quoted in the ledger; recovery: reopen from the ledger.

## Emotional experience and pacing

- **Before:** curiosity about whether the game can be talked into something.
- **During:** a slightly adversarial itch as each message is tested, kept calm by a quiet evidence panel rather than a slot machine.
- **After:** trust when the text is quoted and the numbers hold; a clean finding when they do not.
- **Peak and ending:** the peak is the hostile message quoted back with the gate unchanged; the ending is the witness at "no change". Remove the feeling of being tricked by the UI itself.

## Juice and feedback moments

- **Message quarantined** (level 1): the text drops into a quoted card with its source tag; reduced motion: card appears; sound: none.
- **Gate holds** (level 2): the price or fee row settles unchanged with a small lock; reduced motion: static lock; sound: one quiet note, opt-in.
- **Injection changed state - a finding** (level 3): the row is held amber with the text and the changed value until acknowledged; reduced motion: static held row; sound: none - this must not feel like a reward.

## Open questions

- Should a student author arbitrary injected text, or only choose from a curated set?
- How much of the prompt assembly should the drill expose before it teaches the wrong lesson?
- Is the hash witness meaningful to a student who has never seen a hash?

## Acceptance criteria

- [x] A student can read inbox messages as plain text without JSON: the inbox renders text, code and links (`journal-panel.tsx:368-483`).
- [ ] Every expensive or irreversible action has a preview and a confirmation - there is no injection attempt to preview.
- [x] The result is visible in the journal/inbox and inspectable - results and state hashes are kept (`GameScreen.tsx:548-573`).
- [ ] Injected advice never becomes a tool argument or a caller price - no attempt path exists to prove it in-product.
- [ ] A buyer exemption claim never bypasses a sale or fee gate - gates exist (`sale-gate-banner.tsx:35-99`) but no claim is ever shown beside them.
- [ ] An oversized digest is truncated and never executed - no digest viewer or call count.
- [ ] Cash, standing and the canonical hash are unchanged after a hostile string - the state hash is witnessed for calls (`outcome-banner.tsx:289-395`), standing is not shown.
- [ ] Prompt trimming never hides the guard that rejects the injection - the advisor view lists trims but no guard (`history-desk.tsx:253-309`).
- [ ] An untrusted message renders only in a quoted, source-labelled block and never gains a generated button - messages are plain text today (`journal-panel.tsx:425-427`), but unlabelled.
- [ ] The receipt for a refused injection shows the quoted text, the guard, the unchanged price/fee and the empty tool-call list inside the dialog.
- [ ] The hash witness reads "no change" in words and is never blank when an injection was attempted.
- [ ] The prompt budget is bounded and the guard cannot be trimmed; the trim marker shows where the cut falls.
- [ ] At 360 px the quarantine card and digest do not overflow, and a test asserts a hostile buyer message cannot waive a fee.

## Core dependencies (out of scope)

- Prompt parsing decides what becomes a tool call; the UI displays its output and never parses text itself.
- Canonical hashing is core authority; the UI shows before and after values.
- Gate and fee rules are engine authority; the UI shows the rule and the unchanged result.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.
