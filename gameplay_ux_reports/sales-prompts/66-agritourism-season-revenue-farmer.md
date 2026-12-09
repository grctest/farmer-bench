# Agritourism season revenue - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/66-agritourism-season-revenue-farmer.md` against the current FarmBench dashboard.

## Verdict

Partially supported - `offer_agritourism` and `enroll_non_crop_policy` exist and enforce season, headcount, policy and labour, but the dashboard offers only a generic form: no offerings calendar, policy banner, headcount stepper, day-of checklist or event history.

## What the prompt asks for

- An Agritourism card with this week's offering, expected guests, weather, policy badge and a Host button.
- An offerings calendar: season strip with each offering's window, price per guest and capacity band.
- A host dialog: offering summary, headcount stepper with capacity warning, gross estimate, standing bonus line, labour estimate and net.
- A policy banner: green "Policy active" or amber "A policy is required above 20 guests" with a Get covered button.
- A day-of checklist: setup, parking, signage, staff, first aid and weather plan, each with a checkbox and owner.
- An event history table with date, offering, guests, gross, labour, standing change and net.
- Refusals for out-of-season, over-limit or under-staffed events with the reason and the fix.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| See offerings and seasons | no | no | no | `AGRITOURISM_OFFERINGS` exists in `src/farmbench/engine/diversified-enterprises.ts:33`; not projected to the client |
| Host an event | partial | partial | no | `offer_agritourism` through "More tools"; generic schema form |
| Headcount with capacity warning | partial | partial | no | Schema `minimum`/`maximum` only (`schema-form.tsx:460`); no live warning |
| Policy status and gate | partial | partial | no | `enroll_non_crop_policy`; refusal only as a code |
| Gross / standing / labour preview | partial | partial | no | `PreviewResults` shows changed sections, not numbers (`manager.ts:669`) |
| Day-of checklist | no | no | no | No engine tool or UI |
| Event history | no | no | no | No projection or table |

## Gaps

- `action-catalog` has no agritourism verb; the offering tool is hidden in "More tools" and labelled with a humanized tool name.
- `TurnContext` (`protocol.ts:647`) carries no offering catalog, season windows, prices, capacity, policy status or event history.
- The form cannot show gross/standing/labour before confirming; preview returns only section names.
- The policy requirement is discovered only after a refusal, with no banner or "Get covered" path.
- There is no day-of checklist or owner-hour conflict display, and no event history to review margin.

## Proposed UX

- **Agritourism card**: this week's offering, expected guests, weather, a policy badge and Host.
- **Offerings calendar**: a season strip with each offering's window, price per guest and capacity band; out-of-season entries are greyed with the next window date.
- **Host dialog**: offering summary, headcount stepper (plus/minus plus a text field) with a live capacity warning, gross estimate, standing bonus line, labour estimate and net; a refusal appears inline with the reason and fix.
- **Policy banner**: green "Policy active" or amber "A policy is required above 20 guests" with Get covered.
- **Day-of checklist**: setup, parking, signage, staff, first aid and weather plan, each with a checkbox, owner and a warning when it conflicts with a harvest work order.
- **Event history** table: date, offering, guests, gross, labour, standing change, net.
- **Primary flow**: card -> offering -> headcount -> read gross/labour/net -> host -> checklist -> settlement -> history.

## Data and server needs

- Add `AgritourismOfferView`: `offeringId`, `label`, `seasonWindow`, `pricePerGuestCents`, `capacityBand`, `labourMinutesPerHead`, `ownerHoursPerHead`, `available`.
- Add `AgritourismEventView`: `eventId`, `day`, `offeringId`, `guests`, `grossCents`, `labourCents`, `standingDelta`, `netCents`.
- Add `policyStatus` (active, coverage, expiresDay) to `TurnContext`.
- Return a host `PreviewResult.details` with `grossCents`, `standingBonusCents`, `labourCents`, `netCents`, `policyRequired`; the tool lives in an operations domain, so dry-run preview can carry these.
- Project `get_enterprise_status` into a UI-readable enterprise panel rather than inbox text.
- Reads can extend `GET /api/sessions/:id`; writes stay on `POST /api/sessions/:id/turns`.

## Accessibility

- Keyboard path: Agritourism card -> offering -> host dialog -> checklist.
- Season and status use text plus icon, never colour alone.
- The headcount stepper has plus/minus buttons and a direct text field.
- Estimates are labelled "estimate" and use a consistent currency format; reduced motion disables the event-day animation.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Out-of-season offerings and over-limit headcounts are refused with the reason and the fix.
- [ ] The non-crop policy requirement is visible before a large headcount is set.
- [ ] Gross revenue and labour are shown as separate numbers before and after.
- [ ] Standing's effect on gross is explained in one sentence.
- [ ] A refused event leaves cash and standing unchanged.

## Core dependencies (out of scope)

- The offering catalog, per-guest prices and season windows are catalog data.
- The standing-to-gross multiplier, phase income cap and labour rates are engine calibration.
- Non-crop policy encoding and the 20-guest threshold check are engine rules.
- Owner-hour conflict resolution comes from the labour system.
