# Contract default and appeal - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/35-contract-default-appeal-farmer.md` against the current FarmBench dashboard.

## Verdict

**Partially supported.** An appeal tool and default markers exist, but there is no receivable card, default detail, evidence checklist or buyer marker, so the player cannot see what a default cost or what an appeal would change.

## What the prompt asks for

- A Receivables card with a default banner, a Default detail screen, an Appeal dialog and a buyer card marker.
- Default details: buyer, amount promised, amount recovered, haircut, delay and marker, on a timeline (contract, due day, default day, collection, appeal).
- An appeal dialog with a required-evidence checklist, an attachment area, a preview of what clearing the marker would change and a warning that evidence is mandatory.
- A buyer card marker (`Default on day 210 - appeal open/cleared`) linking to the details.
- Default history that stays inspectable after resolution.
- Warnings: an appeal without evidence will be refused, the buyer stays blacklisted until the marker clears, and exactly what the appeal can and cannot restore.
- A receipt that states what changed and what did not (for example, a permanent haircut).
- Every refused appeal attempt kept visible in the timeline.
- Actions to inspect a default, record one, file an appeal, track a collection and filter buyers.
- An empty state and an AI cockpit view of the appeal attempt and gate result.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Receivable card and default banner | no | no | no | No receivables component; contract payment deadlines appear as amount rows in `journal-panel.tsx` |
| Default detail with haircut and delay | no | no | no | `sales.contracts.defaultMarkers`, `blacklistedBuyers`, `settlementReceiptsCents` exist in `src/farmbench/engine/observe.ts` but are unrendered |
| Appeal dialog with evidence checklist | no | partial | no | `appeal_contract_default` is a generic tool in `More tools`; `SchemaForm` shows its fields, not a checklist or preview of effects |
| Buyer card marker and history | no | no | no | No buyer cards; `reputation` skipped by `records.ts` |
| Receipt stating what was restored | no | partial | no | Inbox text blob only (`InboxEntryView.text`) |
| AI appeal gate result | no | no | partial | `AIScreen.tsx` logs and `/runs` transcript tool names only |

## Gaps

- No receivable or default surface exists in `src/_astro/src`.
- Default markers are plain strings in raw observation; there is no structured default record (amounts, haircut, delay, day, buyer, appeal state).
- The appeal form does not show required evidence, what clearing would restore, or the permanence rules before submission.
- The buyer's blacklist marker is not visible anywhere, so the effect on future offers is invisible.
- Appeal attempts and outcomes are not kept in a readable history.

## Proposed UX

- **Receivables card** (Guided Farm, Money group): rows with buyer, amount due, due date and expected payout. A default bar: `Riverton defaulted - recovered 70%, 12 days late`.
- **Default detail drawer**: summary sentence and timeline `Contract signed -> Due day 150 -> Default day 162 -> Collection day 174 -> Appeal`, with promised, recovered, haircut and delay as separate lines.
- **Appeal dialog**: a checklist of required evidence (`Contract copy`, `Delivery ticket`, `Payment record`) with met/unmet chips, an attachment picker, a preview `Clearing the marker restores: future offers, standing. It does not restore: the $1,400 haircut.` and a warning before submit.
- **Buyer card marker**: `Default on day 162 - appeal open` with a link to the detail.
- **Outcome receipt**: `Appeal accepted - marker cleared, standing restored, haircut unchanged` or `Appeal refused - missing: payment record`, keeping the attempt in the timeline.
- **Empty state**: `No receivables. Deliver a contract to collect.`
- **Primary flow**: receivable -> default detail -> Appeal -> evidence -> preview -> submit -> receipt -> marker updated.

## Data and server needs

- Add a `receivables` projection to `TurnContext`: contract id, buyer, promisedCents, recoveredCents, haircutCents, delayDays, dueDay, defaultDay, marker status, appeal attempts (`day`, `outcome`, `missingEvidence`), `enablingTool`.
- Project `sales.contracts.defaultMarkers` and `blacklistedBuyers` with structured buyer references, not only strings.
- Expose the appeal evidence requirements and the clearable/non-clearable effects from the engine for the dialog preview.
- Return structured appeal outcomes into `InboxEntryView.details` and keep them in session history.
- Redaction: keep recovery rate and appeal scoring internals hidden; state exactly what changed.

## Accessibility

- The evidence checklist uses check/cross with words.
- Amounts and dates are tabular; the timeline is a readable list.
- Appeal outcomes are announced with text, not a colour flash.
- Keyboard path: Receivables -> default -> Appeal -> evidence -> submit.
- Reduced motion disables the stamp animation.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A default shows the promised amount, recovered amount, haircut and delay.
- [ ] The blacklist marker is visible on the buyer and explains its effect.
- [ ] The appeal dialog lists the required evidence before submission.
- [ ] An appeal without evidence is refused with the missing items named.
- [ ] An appeal with evidence changes the marker and the related state, and the receipt says what changed.

## Core dependencies (out of scope)

- Haircut percentage, collection delay, recovery rate and appeal evidence rules are engine calibration.
- Default probability and buyer behavior come from the reputation and contract systems.
- What an appeal legally restores is engine policy; the UI must describe it exactly.
