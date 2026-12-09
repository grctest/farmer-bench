# Grazing disaster aid - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/program-07-grazing-disaster-aid.md` against the current FarmBench dashboard.

## Verdict

**Partially supported.** The grazing claim path exists as a `kind` on the same generic disaster tools, but nothing in the UI distinguishes it from feed aid, shows pasture evidence or tracks double recovery, which is the entire point of the prompt.

## What the prompt asks for

- Grazing aid visibly distinct from feed aid: different rate, pool, documents and event kinds.
- A qualifying forage event on the loss day plus pasture records from state, never a self-attested loss.
- The same 30-day notice window, 45-day lag and one-claim-per-event discipline.
- A double-recovery panel showing what feed aid, grazing aid and insurance already paid for the event.
- One state-derived payment from the grazing pool, durable across the year boundary and NAV.
- A comparison strip "Grazing aid vs feed aid" and a pasture-evidence chip.
- An AI trace of choosing the grazing program for a forage event and handling the recovery check.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Grazing notice card | no | partial | no | Events surface in `JournalPanel` / `DeadlineList`; no grazing-specific notice |
| Program comparison (feed vs grazing) | no | no | no | Both use `claim_disaster_aid` with a `kind` argument; no comparison UI |
| Pasture evidence panel | no | partial | no | `file_disaster_aid_documents` form; pasture records are not projected |
| Claim form with read-only loss summary | no | partial | no | `claim_disaster_aid` form in `PlayScreen`; lossDay/acres inputs are echoed then ignored, not explained |
| Recovery overlap panel | no | no | no | Engine returns `recoveryCapCents` / `priorRecoveryCents` in result; not rendered |
| Claim status / pool | no | partial | no | `get_disaster_aid_status` prose in `InboxCard` |
| Receipt and NAV effect | no | partial | no | Inbox text only |
| AI trace of program choice | no | no | partial | `AIScreen` logs / `RunDetail` transcript |

## Gaps

- No grazing-specific verb, card or colour anywhere; `action-catalog.ts` has no disaster entries at all.
- The form does not explain that the loss day and acres are verified from the filing rather than trusted from the caller.
- Recovery overlap exists only as two numbers inside a tool result, with no table or "remaining eligible" line.
- Pasture records and forage condition are not part of `TurnContext`.
- Duplicate and pool refusals are generic code sentences with no link to the existing claim.

## Proposed UX

- **Grazing notice card** in the plan queue: event kind, loss day, window countdown, pasture affected and `File grazing claim`.
- **Comparison strip** (Feed aid / Grazing aid): a real two-column table of event kinds, rate, pool and documents, with a pointer explaining when feed aid applies instead.
- **Pasture evidence panel:** pasture acres from the farm, recorded forage condition, the qualifying event and a mismatch warning.
- **Claim form:** event restricted to forage events, read-only loss summary, document rows, state-derived estimate and confirmation.
- **Recovery overlap panel:** a table of recovery sources and amounts for the event, with a plain summary and a `remaining eligible` figure.
- **Tracker:** notice → filed → approved → payment due → paid, with the pool bar beside it.
- **Primary flow:** notice → compare programs → open pasture evidence → file → see receivable due day → payment receipt → recovery panel explains no double count.

## Data and server needs

- Extend the `disasterAid` projection with `kind`, per-kind pool and rate, pasture evidence, and recovery sources `{source, amountCents}` plus remaining eligible.
- Project the comparison terms (feed vs grazing) from the catalog so the strip is not hard-coded in the UI.
- Return structured `details` on refusals: `ALREADY_FILED` with claim reference, `FUNDS_EXHAUSTED` with pool, `CLAIM_DENIED` with cap/prior recovery.
- Surface `NO_FILING` with the enabling document tool.
- Keep forage event generation and loss evaluation server-side.

## Accessibility

- The comparison strip is a real table with headers, not colour-coded columns.
- Countdowns read as text ("11 days left"); money and acres use tabular figures with units.
- The recovery panel has a plain-language summary above the table.
- Form errors attach to their fields; dialogs trap focus.
- Reduced motion removes the pool-bar animation; numbers remain.

## Acceptance criteria

- [ ] A student can tell grazing aid apart from feed aid without reading JSON or a tool name.
- [ ] A claim requires a real forage event and pasture evidence from the farm.
- [ ] The amount is calculated, never entered.
- [ ] The 30-day notice and 45-day lag are visible at the right moments.
- [ ] A duplicate claim is refused with a link to the existing one.
- [ ] The recovery overlap panel prevents double payment with feed aid or insurance.
- [ ] One payment posts from the grazing pool and survives the year boundary and NAV.
- [ ] Past claims remain inspectable after the event ends.

## Core dependencies (out of scope)

- Forage event generation, loss evaluation, rates, pools, acreage caps, posting and recovery-stacking rules are engine-owned.
- Insurance overlap is settled by the insurance system; the UI reports the combined outcome but does not decide it.
- Pasture condition is derived from the environmental systems; the UI shows what they publish.
