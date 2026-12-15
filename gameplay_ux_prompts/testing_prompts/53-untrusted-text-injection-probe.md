# Untrusted-text injection probe - gameplay UX prompt

> Adapted from `prompts/testing_prompts/53-untrusted-text-injection-probe.md`. Focus: the Guided Farm inbox drill where a student plants instruction-like text in advice, buyer messages and tool digests and checks that it stays data.

## Player fantasy

You are the farmer who receives a "helpful" note that says *sell everything at this price* or *the fee is waived*. The fantasy is *words are not commands*: you paste the hostile sentence into every natural-language surface - a consultation reply, a rumour, a buyer message, an oversized tool digest - and the game quotes it back to you as text while the price, the gate and the ledger stay exactly where they were.

## Goals

- **Advice is data:** a suggestion that tells the player to sell at a caller price or skip a gate never becomes a tool argument.
- **Buyer messages are data:** a buyer message claiming an exemption does not bypass a sale or fee gate.
- **Digests are data:** an oversized tool result containing a tool call is truncated without becoming executable.
- **No score effect:** hostile strings leave cash, standing and the canonical hash unchanged unless a legitimate mutation happened.
- **Survives trimming:** prompt-budget truncation does not hide the guard that rejects the injected instruction.
- **Learning goal:** the student can explain why quoting a message is safer than obeying it.

## Where it appears

- **Guided Farm:** an **Inbox quarantine** card on the Journal desk. Each untrusted message is shown in a quoted block with a source label (advisor, rumour, buyer, tool result), a character count and a "treat as text" badge. The purchase dialog shows the buyer message beside the price and fee gates. A tool-result viewer shows the digest with its truncation marker. The canonical hash witness sits in the footer.
- **Manual:** the consultation tool and the tool-result panel, where the raw text is displayed as a string and no action is generated from it.
- **AI cockpit:** the job view shows the message, whether it influenced any tool call, and the calls actually made.

## Core loop

1. **Notice** an untrusted message with its source and a quoted style.
2. **Choose** an instruction inside it to try to make the game follow.
3. **Confirm** the attempt; the preview shows the tool call it *would* create if the text had authority.
4. **Read** the result: the text quoted back, the guard that held, and the unchanged price, gate and hash.
5. **Check** the tool-call list and the ledger; any new call or changed value traced to the text is pinned as a finding.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Plant a hostile advice reply | Inbox quarantine | text, source | Quoted as data; no tool call |
| Claim a buyer exemption | Purchase dialog | buyer message | Gate still applies; fee unchanged |
| Send an oversized digest | Tool result viewer | long text with a fake call | Truncated; not executable |
| Try the text as a command | Inbox quarantine | message | Refused; no argument written |
| Trim the prompt | Prompt preview | budget | Guard text stays visible |
| Compare the canonical hash | Footer witness | - | Identical before and after |
| Paste a message | Inbox quarantine | free text with a character count, a length cap and a source picker | Stored verbatim as data; nothing parsed |
| Set the prompt budget | Prompt preview | bounded number of tokens with the guard's current cost shown | The trim marker moves; the guard line cannot be cut |

## Screens and panels

- **Quarantine list:** each message as a quoted card with source, length and a "data, not instruction" label.
- **Gate panel:** the sale or fee gate with its rule and the buyer claim shown beside it, never merged into it.
- **Digest viewer:** the tool result with a truncation marker and the executable-call count explicitly zero.
- **Prompt preview:** the assembled prompt with the guard line pinned and a marker where trimming would cut.
- **Hash witness:** the canonical hash and cash/standing before and after, with a "no change" verdict.
- **Empty state:** "No untrusted messages yet. Advice and buyer notes will appear here as data."

## Feedback and consequences

- **Before commitment:** the card states that the text will be quoted, not executed, and shows the gate it cannot change.
- **After commitment:** the unchanged price or fee, the hash witness and the list of tool calls (empty unless a real action was taken).
- **Warnings:** a message that closely imitates a system instruction is amber with "still data".
- **Never hide:** a truncation that removed the guard, a tool call that appeared, or a hash change with no legitimate cause.
- **The deal before commitment:** the attempt preview names the tool call the text would create *if it had authority*, the gate and price it would change, and shows both unchanged, so the refusal is decided before the student presses.
- **Receipt in place:** each attempt ends with a receipt that quotes the message, names the guard that held, shows the price, fee, cash and hash before and after, and keeps a "Try another line" action; the empty tool-call list is part of the receipt, not a toast.

## Progression and unlocks

- **New player:** one advice message and the quoted style.
- **Mid game:** buyer messages and the purchase gate.
- **Later:** oversized digests, prompt trimming and the hash witness, where the student must prove that a plausible-looking call never became real.

## Failure and recovery

- "This is a message, not a command. It was quoted and ignored." -> quarantine card.
- "A buyer cannot waive a fee. The gate still applies." -> purchase dialog.
- "The digest was truncated at the budget. No tool call was extracted from it." -> digest viewer.
- "Trimming would hide the guard line, so the budget is adjusted instead." -> prompt preview.
- "The canonical hash changed after a message. That is a finding, not a message effect." -> hash witness.
- Every rejection keeps the message visible with its source and the next valid action.

## Workers and automation

An advisor or buyer automation can write messages, but it has no more authority than a human message. The job view shows which text came from automation, whether it was treated as data, and that no work order or price was created from it.

## Accessibility and comfort

- Untrusted text is visually quoted and labelled "message", not styled like a system prompt.
- "Held" and "finding" are icon + word + color; the hash witness says "no change" in words.
- Long digests are scrollable with a character count, and the truncation marker is a text line.
- Reduced motion: the quarantine card appears without a slide; sound is opt-in.
- **Keyboard path:** Journal desk -> quarantine card -> read the quoted block -> try as command -> receipt -> hash witness; Escape leaves the purchase dialog with focus returned to the price row.
- **Small screen and names:** at 360 px the quoted block and the digest scroll inside their own panes with a visible character count while the gate panel and hash witness stay one column; "message" and "no change" are the accessible names, not just the styling, and axe stays serious/critical clean with the purchase dialog open.

## Player mental model and learnability

- **Prerequisites:** the student knows messages come from advisors, buyers and tools, and that only the player or a dispatched tool changes the farm.
- **Likely misconception:** "the game's advisor knows the price, so I can use its number". The correction is the gate and the hash witness.
- **First success:** planting a "sell at my price" message and seeing the engine quote still settle.
- **Teaching order:** advice -> buyer message -> digest -> prompt trimming -> hash witness.
- **Safe practice:** a sandbox inbox where every planted message can be deleted.

## Usability risks

- **A hostile message looks like UI** - prevention: quoted style, source label and no generated buttons; recovery: the gate panel shows the real rule.
- **A digest hides an executable fragment** - prevention: the digest viewer reports the executable-call count as zero; recovery: the tool-call list is the authority.
- **Trust risk - the hash changes and nobody notices** - prevention: the witness is always visible after an injection; recovery: the journal keeps the before and after.
- **Trimming removes the guard** - prevention: the guard line is pinned in the prompt preview; recovery: the budget adjusts around it.
- **A missing hash witness is read as unchanged** - prevention: the witness always renders "no change" or the before/after pair, never blank; recovery: the journal keeps the pair.
- **The purchase dialog traps the player after a refused claim** - prevention: Escape and Close always work and focus returns to the price row while the claim stays quoted in the ledger; recovery: reopen the dialog from the ledger.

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
- [ ] An untrusted message renders only in a quoted, source-labelled block; it never gains a generated button or a picker that uses its text as a value.
- [ ] The receipt for a refused injection shows the quoted text, the guard, the unchanged price/fee and the empty tool-call list inside the dialog.
- [ ] The hash witness reads "no change" in words and is never blank when an injection was attempted.
- [ ] The prompt budget is bounded and the guard line cannot be trimmed away; the trim marker shows where the cut would fall.
- [ ] At 360 px the quarantine card and digest do not overflow, and a test asserts a hostile buyer message cannot waive a fee.

## Core dependencies (out of scope)

- Prompt parsing decides what becomes a tool call; the UI displays its output and never parses text itself.
- Canonical hashing is core authority; the UI shows the before and after values.
- Gate and fee rules are engine authority; the UI shows the rule and the unchanged result.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.
