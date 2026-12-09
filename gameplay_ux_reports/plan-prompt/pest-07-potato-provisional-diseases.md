# Potato PVY and blackleg (provisional) - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/pest-07-potato-provisional-diseases.md` against the current FarmBench dashboard.

## Verdict

Not supported - there is no pest encyclopedia, no provisional marking, and no entry for PVY or blackleg; the only potato disease surface is free-text Inbox output from `scout_field`/`get_disease_risk`.

## What the prompt asks for

- Present PVY and blackleg as two separate entries, each with its own profile, never collapsed.
- Mark them clearly as provisional / research in progress wherever they appear.
- Explain the relationship with late blight: late blight is the active problem when potato fields resolve; PVY and blackleg are informational until implemented.
- Never invent a loss, a treatment charge or a resistance penalty for a provisional disease.
- If a loss is claimed, it must be real and settled; otherwise say "not yet simulated".
- Keep scouting able to surface each entry honestly.
- Provide two encyclopedia cards with reference-only cost/efficacy/max-loss, a provisional notice block, a quieter field-card list, an AI trace and an empty state.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Two distinct PVY and blackleg entries | no | no | no | The pest profiles exist in the engine (`pests.ts`) but are not entities and appear nowhere in the dashboard |
| Provisional ribbon/notice | no | no | no | No component renders provisional status; `ToolView` and `EntityRecordView` have no such field (`protocol.ts:600-627`) |
| Pest encyclopedia | no | no | no | Records is a flat id list (`records-dialog.tsx:20-30`); pest profiles are catalog constants, not farm state |
| Late-blight precedence explained | no | no | no | First-match is engine-internal (`pestProfileForCrop`); no UI explains it |
| No phantom loss/charge | yes | yes | no | Nothing is charged for provisional profiles today, but this is invisible rather than affirmed |
| Scout surfaces each entry honestly | partial | partial | no | `scout_field` returns one resolved profile; provisional entries are excluded unless explicitly requested (`pests.ts`), and the result is prose in the Inbox |
| Reference numbers marked "not charged" | no | no | no | No UI shows the reference cost, efficacy or maximum loss |
| Feedback/report action | no | no | no | No pest feedback control exists |
| Empty state | no | no | no | No provisional-disease surface at all |

## Gaps

- No pest encyclopedia or detail page, so the two profiles cannot be shown separately or marked provisional.
- No "provisional" concept in the protocol or components; nothing can display the ribbon consistently.
- No explanation of late-blight first-match precedence; a student seeing potato pressure has no way to learn why late blight is the active one.
- No honest "not yet simulated" statement anywhere; absence of phantom loss is accidental, not communicated.
- No feedback action to report a problem with a provisional entry.
- No empty state.

## Proposed UX

- **Records → Pests** becomes a real detail directory with two cards: "Potato virus Y (PVY)" and "Blackleg", each with host, conditions, reference control cost ($38/acre, $32/acre), efficacy (55%, 50%), maximum loss (30%, 28%) and a prominent **Provisional** ribbon. Every figure is labelled "reference only - not charged".
- **Provisional notice block** on each card: "This disease is modeled provisionally. It may not yet affect your crop. We will never show you a loss we did not simulate."
- **Field card secondary line** on potato fields: "Other potato risks: PVY (provisional), Blackleg (provisional)" in a quieter style than the active late-blight card.
- **AI trace panel** in the run detail: "Active: late blight. Informational: PVY, blackleg. No settlement applied."
- **Feedback action** on each card ("Report a problem") that records a note and confirms "Thanks - your note was recorded."
- **Empty state**: "No provisional disease events this season."
- Primary flow: open potato field → see active problem plus provisional list → open each card → read reference numbers and the provisional notice → scout → observe no extra charge → harvest and sell with no phantom loss.

## Data and server needs

- A `PestProfileView` projection from the server's pest profiles, including `provisional: true`, reference cost/efficacy/max-loss and a plain-language status.
- `FieldPestView` must name both the active resolved problem and the informational provisional list, with an explicit `chargeCents: 0` / `settlement: 'none'` marker.
- Protocol: `PestProfileView`, `ProvisionalNoticeView`, and a `ProblemResolutionView` for the AI trace.
- Routes: `GET /api/sessions/:id/pests/profiles`; optional `POST /api/sessions/:id/pests/profiles/:id/feedback` if feedback is stored server-side (a local note is acceptable first).
- Redactions: Records skips `evidence` and `market` (`records.ts:15-29`); the profiles are catalog data, so they must be served deliberately rather than reconstructed from farm state. `redactSeeds` (`observation.ts:22-36`) does not affect this data.

## Accessibility

- Provisional status is text + icon + pattern, never colour alone.
- Keyboard path into each encyclopedia card; the ribbon is included in the accessible name ("PVY, provisional").
- Numbers read as words with units; screen-reader labels say "reference only, not charged".
- No motion is required anywhere in this flow.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation (nothing here is chargeable, and the UI says so).
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student sees PVY and blackleg as two distinct entries with distinct profiles.
- [ ] Each is clearly marked provisional wherever it appears.
- [ ] Late blight is the active potato problem and is never shadowed.
- [ ] No phantom loss, charge or resistance is applied for a provisional disease.
- [ ] The UI explains the difference between documented and simulated risk.
- [ ] Any future promotion of a disease is announced and explained.
- [ ] Rejections and no-ops are specific and non-destructive.

## Core dependencies (out of scope)

- Whether PVY and blackleg get live pressure, treatment and settlement paths.
- First-match ordering among potato diseases.
- Degree-day bands, thresholds and resistance constants for each profile.
