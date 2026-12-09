# Parasitic wasp release - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/beneficial-03-parasitic-wasp.md` against the current FarmBench dashboard.

## Verdict

Partially supported: the wasp release can be issued from the specialist tool form, but the corn-only eligibility, short-window timing, specialist comparison and expiry path that make this prompt teach a trade-off are absent.

## What the prompt asks for

- Present the wasp honestly: corn rootworm only, 2,600¢/acre, 25 days, provisional 0.4 efficacy (the highest of the beneficials).
- Make the specialist trade-off clear against lacewing: highest efficacy and price, narrowest target, shortest window.
- Guide the player to corn fields with rootworm and refuse mismatched fields with a reason.
- Keep the 25-day countdown, suppression band, expiry and six-release cap visible.
- Compare cost with lacewing and with a soil or foliar spray.
- Connect the release to scouting and harvest quality.
- Warn several days before expiry because the window is short, and offer "Scout now" or "Release again".

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Scout rootworm in a corn field | partial | partial | partial | `scout` action in `action-catalog.ts`; pest detail only as free text in journal/inbox |
| Field eligibility (corn + rootworm) | partial | partial | no | Engine rejects the call; UI shows the code through `language.ts`, with no field-level explanation |
| Release with total and expiry | partial | partial | no | `release_beneficials` specialist form in `tool-index-dialog.tsx`; no computed total or expiry date |
| Specialist comparison strip | no | no | no | No comparison component exists |
| Active release with 18/25 days left | partial | partial | no | `get_field_status` text in `InboxCard`; no card or countdown |
| Cap / duplicate / expiry recovery | partial | partial | no | Engine reasons return as codes; no history or "Release again" action |
| Post-release scouting link | no | no | no | Journal entries are flat turn records |

## Gaps

- `ActionDialog` offers a raw `beneficialId` select (or text) and a field select; it does not filter fields by crop or show rootworm pressure, so the corn-only lesson is learned only by failing.
- No efficacy/duration/price comparison exists to teach "specialist versus generalist".
- No countdown card, expiry reminder, or history table.
- `suggestions.ts` cannot raise a "Rootworm in Field 2" card because pest data is not a structured context field.
- AI mode shows the release call in the log only; scouting evidence is not paired with it.

## Proposed UX

When rootworm is found in corn, raise a **Rootworm in Field 2** suggestion. Its planner shows a **Specialist comparison strip**: parasitic wasp (corn rootworm · 2,600¢/acre · 25 days · provisional 0.4), lacewing (2 targets · 2,200¢ · 35 days · 0.3) and a rootworm spray, each with a "best when" line. The wasp is preselected only when rootworm pressure is heavy. The **Release dialog** shows the corn field summary, acres, per-acre price, total, cap meter, exact expiry date and a short-window warning. A **Field eligibility list** marks corn fields with rootworm as selectable and explains others ("Wasp targets corn rootworm only"). After release, the active card reads "Parasitic wasp - corn rootworm - 18 of 25 days left" with a scout action. At three days remaining, an expiry card offers "Scout now" or "Release again". Expired rows stay in history.

## Data and server needs

- `TurnContext` projections: per-field `cropId`, `pests[]` with severity, `beneficialReleases[]`; and a `beneficials[]` catalog with `targetPests[]`, `centsPerAcre`, `activeDays`, `efficacyBand`.
- Structured rejection details from `release_beneficials` (for example `{ reason: 'wrong_crop', fieldId, requiredCrop: 'corn' }`) so the dialog can explain instead of decoding an error code.
- Optional `GET /api/sessions/:id/fields/:fieldId/pests` route in `manager.ts` if the context gets too large; otherwise the existing turn context is sufficient.
- Existing seed redaction is adequate; beneficial and pest data are public.

## Accessibility

- The comparison strip is a real table with text headers; target chips use full pest names.
- Efficacy is always "provisional 0.4" with provenance, never a bare number.
- Countdown is both an expiry date and days remaining, readable by screen readers.
- Units are consistent (¢/acre and total ¢) with tabular figures.
- Reduced motion removes pulses and bar tweens.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can tell that the wasp targets only corn rootworm, lasts 25 days and costs 2,600¢/acre.
- [ ] Fields without rootworm are refused with a clear reason and next action.
- [ ] Total cost and expiry date are shown before confirmation.
- [ ] The comparison with lacewing teaches the specialist trade-off.
- [ ] Cap, duplicate and expiry paths are non-destructive and recoverable.
- [ ] The post-release scouting result is linked to the release.

## Core dependencies (out of scope)

- Suppression, pest pressure and harvest settlement are core-owned; the UI displays the provisional band and observed results.
- Cash-only purchasing is a catalog limitation; show it honestly and add lot selection only when real beneficial lots exist.
