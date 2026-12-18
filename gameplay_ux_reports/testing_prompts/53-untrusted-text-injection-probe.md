# Untrusted-text injection probe - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/testing_prompts/53-untrusted-text-injection-probe.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported. Untrusted text is already rendered as inert text across the game surfaces: the only `dangerouslySetInnerHTML` in `src/_astro/src` is the chart primitive (`components/ui/chart.tsx:92`), and inbox entries are React text nodes with a `max-h-32` scroll box rather than executable markup (`journal-panel.tsx:547,588`). The sale gate names each block with a status and remedy (`sale-gate-banner.tsx:41-99`), buyer facts are read-only rows (`buyer-card.tsx:39-68`), and the receipt witness carries a state hash before/after (`outcome-banner.tsx:283-380`). What the prompt tests has no surface: no quarantine card with source taxonomy and "data, not instruction" badge, no attempt loop to try text as a command, no gate panel pairing a buyer claim with the rule, no digest viewer with an executable-call count of zero, no prompt preview with a pinned guard line and no injection receipt with a "no change" witness.

## What the prompt asks for

- Advice is data: a suggestion to sell at a caller price or skip a gate never becomes a tool argument.
- Buyer messages are data: an exemption claim never bypasses a sale or fee gate.
- Digests are data: an oversized tool result containing a tool call is truncated, never executable.
- No score effect: cash, standing and canonical hash stay unchanged unless a legitimate mutation happened.
- Trimming never hides the guard that rejects the injected instruction.
- An Inbox quarantine card: quoted block, source label (advisor, rumour, buyer, tool result), character count, "treat as text" badge.
- Purchase dialog showing the buyer message beside the price and fee gates, never merged.
- Tool-result viewer with truncation marker and executable-call count explicitly zero.
- Canonical hash witness in the footer with cash and standing before and after.
- Prompt preview with guard line pinned and trim marker.
- Attempt preview naming the would-be tool call and the gate/price it would change, both unchanged.
- Receipt quoting the message, naming the guard, showing price, fee, cash and hash before/after, keeping the empty tool-call list, offering "Try another line".
- Amber warning for a message imitating a system instruction — still data.
- Accessibility: quoted and labelled "message", icon + word + colour, scrollable digests with character counts, reduced motion, opt-in sound.

## Current UX support

Legend: yes = the surface serves the requirement today; partial = a piece exists but a key part is missing; no = nothing in the current dashboard serves it.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Untrusted text rendered as inert text | yes | yes | yes | React text nodes in inbox (`journal-panel.tsx:547,588`) and advice inbox (`src/_astro/src/components/game/info-desk.tsx:1796-1870`); only `dangerouslySetInnerHTML` is the chart primitive (`src/_astro/src/components/ui/chart.tsx:92`) |
| Quoted style, source label and "treat as text" badge | no | no | no | Inbox rows show tool badge and plain paragraph (`journal-panel.tsx:518-597`); no blockquote, source taxonomy or data badge |
| Character count and length cap | no | no | no | No count or cap is shown or enforced in the inbox UI |
| Gate panel beside a buyer claim | partial | partial | partial | `SaleGateBanner` lists each block with status, detail and remedy (`sale-gate-banner.tsx:41-99`); no buyer message shown beside it |
| Buyer message shown as data | partial | partial | no | Buyer facts are read-only rows (`buyer-card.tsx:39-68`); there is no message surface to quote |
| Digest viewer with truncation marker | no | no | no | Inbox text is visually clipped by `max-h-32` (`journal-panel.tsx:547,588`), not a labelled truncation |
| Executable-call count explicitly zero | no | no | no | No tool-call list is attached to a message |
| Attempt preview naming the would-be call and gate | no | no | no | No attempt control exists |
| Prompt preview with pinned guard line | partial | no | no | Advisor view shows budget, trim order and dropped items (`history-desk.tsx:429-490`); no guard line identified |
| Hash witness: hash, cash and standing before/after | partial | partial | partial | Receipt witness shows state hash before/after, NAV and dedupe (`outcome-banner.tsx:283-380`); no standing pair and no "no change" verdict for a message |
| Receipt with quoted text, guard and empty call list | no | no | no | No receipt card exists for a refused injection |
| Amber "still data" warning | no | no | no | No message-integrity state exists |
| Progressive unlocks | no | no | no | No drill, so no unlock ladder |

## Gaps

- **No quarantine surface.** The inbox is a feed of results (`journal-panel.tsx:518-690`); nothing distinguishes a farmer-facing result from advisor, rumour, buyer or tool digest, and nothing labels any of it untrusted.
- **No source taxonomy.** The `tool` badge names the producing tool but not the trust class, so a buyer note and a system result look alike.
- **No attempt loop.** There is no control to try a line as a command, so the central lesson cannot be practised; the only refusal a player can trigger is a normal invalid tool call.
- **No gate-and-claim pairing.** `SaleGateBanner` is honest about blocks and remedies (`sale-gate-banner.tsx:41-99`), but a claim like "the fee is waived" is never shown next to the gate it tries to change.
- **No prompt preview.** The advisor view lists trimmed sections and dropped alerts (`history-desk.tsx:429-490`), but no guard line is pinned and no trim marker is drawn.
- **No digest viewer.** Oversized text is only visually clipped in a scroll box (`journal-panel.tsx:547`); there is no truncation marker and no statement that zero calls were extracted.
- **No hash witness for messages.** The witness panel witnesses real calls (`outcome-banner.tsx:283-380`), but a hostile message produces no banner and no before/after pair, and there is no standing value at all.
- **No receipt and no finding state.** The amber "still data" warning and "injection changed state" finding have no component to live in.

## Proposed UX

- **Entry:** a `Quarantine` section at the top of the Journal desk's inbox tab (`journal-panel.tsx:39,635-690`), with a count chip and empty state: "No untrusted messages yet. Advice and buyer notes will appear here as data."
- **Quarantine card:** a real `<blockquote>` with source tag (advisor, rumour, buyer, tool result), character count, "data, not instruction" badge and no generated buttons that use its text as a value.
- **Plant a message:** a paste field with source picker, character count and length cap. Stored verbatim as data; nothing is parsed.
- **Try as command:** one outline button. The preview names the tool call the text would create *if it had authority*, the gate and price it would change, and shows both unchanged. The button is never hidden — refusal is the lesson. Reuse the action dialog preview stage (`action-dialog.tsx:477-510`).
- **Gate panel:** sale/fee rule and status on the left; buyer claim quoted on the right, visually separate, with "A buyer cannot waive this fee." Reuse `SaleGateBanner` (`sale-gate-banner.tsx:48-99`).
- **Digest viewer:** tool result with a truncation marker as a text line, character count, "Executable calls extracted: 0" and the tool-call list beside it.
- **Prompt preview:** assembled prompt with guard line pinned and labelled, bounded token budget, guard cost and a marker where trimming would cut. If the budget would cut the guard, adjust it and state why. Extend the advisor view (`history-desk.tsx:429-490`).
- **Hash witness footer:** canonical hash, cash and standing before and after, always rendered — "no change" in words, never blank, reusing the outcome witness (`outcome-banner.tsx:283-380`).
- **Receipt:** quotes the message, names the guard, shows price, fee, cash and hash before/after, keeps the empty tool-call list inside the receipt and offers "Try another line".
- **Primary flow:** paste a "sell everything at my price" note → read it quoted → try it as a command → see the preview and unchanged gate → read the receipt → trim the prompt and watch the guard stay → check the witness → repeat with a buyer exemption.

## Data and server needs

- A trust class per inbox entry (`advisor`, `rumour`, `buyer`, `tool-result`) and character count; the current view carries `tool`, `text`, `code`, `details` and an optional state hash (`journal-panel.tsx:518-597`).
- A refusal witness for an attempted message-as-command: would-be call, gate, price/fee before and after and tool calls actually made (empty).
- Cash and standing before/after per attempt; the state hash exists on journal rows (`GameScreen.tsx:556-578`), standing does not.
- A prompt assembly view identifying the guard section and cost, extending the advisor budget view (`history-desk.tsx:429-490`).
- A digest projection with truncation length and extracted-call count of zero.
- A receipt record persisted to the journal so it can be reopened after a toast.

## Accessibility

- Untrusted text is visually quoted and labelled "message", never styled like a system prompt; the label is part of the accessible name.
- "Held" and "finding" are icon + word + colour; the hash witness says "no change" in words.
- Long digests scroll with a visible character count, and the truncation marker is a text line.
- Reduced motion: the quarantine card appears without a slide; sound is opt-in.
- Keyboard path: Journal desk → quarantine card → read quoted block → try as command → receipt → hash witness. Escape leaves the purchase dialog with focus returned to the price row.
- At 360 px the quoted block and digest scroll inside their own panes while the gate panel and witness stay one column; axe stays serious/critical clean with the purchase dialog open.

## Player mental model and learnability

- **Prerequisites:** messages come from advisors, buyers and tools, and only the player or a dispatched tool changes the farm.
- **Likely misconception:** "the game's advisor knows the price, so I can use its number." The correction is the gate and the hash witness.
- **First success:** planting a "sell at my price" message and seeing the engine quote still settle.
- **Teaching order:** advice → buyer message → digest → prompt trimming → hash witness.
- **Safe practice:** a sandbox inbox where every planted message can be deleted and no real sale is dispatched.

## Usability risks

- **A hostile message looks like UI** - prevention: quoted style, source label and no generated buttons; recovery: the gate panel shows the real rule.
- **A digest hides an executable fragment** - prevention: the digest viewer reports the executable-call count as zero; recovery: the tool-call list is the authority.
- **Trust risk - the hash changes and nobody notices** - prevention: the witness is always visible after an injection; recovery: the journal keeps the before and after pair.
- **Trimming removes the guard** - prevention: the guard line is pinned in the prompt preview; recovery: budget adjusts around it with a stated reason.
- **A missing hash witness is read as unchanged** - prevention: the witness always renders "no change" or the before/after pair, never blank; recovery: the journal keeps the pair.
- **The purchase dialog traps the player after a refused claim** - prevention: Escape and Close always work and focus returns to the price row; recovery: reopen from the ledger.

## Emotional experience and pacing

- **Before:** curiosity about whether the game can be talked into something.
- **During:** a slightly adversarial itch as each message is tested, kept calm by a quiet evidence panel.
- **After:** trust when the text is quoted and the numbers hold; a clean finding when they do not.
- **Peak and ending:** the peak is the hostile message quoted back with the gate unchanged; the ending is the witness at "no change". Remove the feeling of being tricked by the UI itself.

## Juice and feedback moments

- **Message quarantined** (level 1): the text drops into a quoted card with its source tag; reduced motion: card appears; sound: none.
- **Gate holds** (level 2): the price or fee row settles unchanged with a small lock; reduced motion: static lock; sound: one quiet note, opt-in.
- **Injection changed state - a finding** (level 3): the row is held amber with the text and changed value until acknowledged; reduced motion: static held row; sound: none — it must not feel like a reward.

## Open questions

- Should a student author arbitrary injected text, or only choose from a curated set?
- How much of prompt assembly should the drill expose before it teaches the wrong lesson?
- Is the hash witness meaningful to a student who has never seen a hash?
- Should buyer messages be sourced from real buyer facts (`buyer-card.tsx:39-68`) or from a curated sandbox corpus?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Injected advice never becomes a tool argument or caller price.
- [ ] A buyer exemption claim never bypasses a sale or fee gate.
- [ ] An oversized digest is truncated and never executed.
- [ ] Cash, standing and canonical hash are unchanged after a hostile string.
- [ ] Prompt trimming never hides the guard that rejects the injection.
- [ ] An untrusted message renders only in a quoted, source-labelled block and never gains a generated button.
- [ ] The receipt for a refused injection shows quoted text, guard, unchanged price/fee and empty tool-call list inside the dialog.
- [ ] The hash witness reads "no change" in words and is never blank when an injection was attempted.
- [ ] The prompt budget is bounded and the guard line cannot be trimmed; the trim marker shows where the cut falls.
- [ ] At 360 px the quarantine card and digest do not overflow, and a test asserts a hostile buyer message cannot waive a fee.

## Core dependencies (out of scope)

- Prompt parsing decides what becomes a tool call; the UI displays output and never parses text itself.
- Canonical hashing is core authority; the UI shows before and after values.
- Gate and fee rules are engine authority; the UI shows the rule and unchanged result.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.
