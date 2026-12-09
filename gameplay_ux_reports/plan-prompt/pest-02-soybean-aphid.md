# Soybean aphid - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/pest-02-soybean-aphid.md` against the current FarmBench dashboard.

## Verdict

Partially supported - scout and spray exist as chores and `release_beneficials` exists in More tools, but the beneficials tray, pressure-versus-threshold view, beneficial-harm warning, resistance meter and harvest attribution are absent.

## What the prompt asks for

- Make aphid pressure legible early, while it is still cheap to act.
- Teach the economic threshold behind "spray because it pays": cost, efficacy and maximum loss.
- Make beneficials (lady beetle, lacewing, parasitic wasp, predatory mite) a visible, usable ally that suppresses the same pressure.
- Warn that a spray also reduces beneficials before the player commits.
- Show resistance growth from repeated same-mode sprays.
- Make an untreated outbreak reduce real yield or grade, and follow the lot to the buyer.
- Keep the 420 degree-day band honest: a forecast, not a settled loss.
- Provide a field health card, aphid drawer with a beneficial lineup, treatment compare, beneficials tray, resistance meter, harvest attribution, alerts and an AI explanation.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Aphid chip on the soybean field card | no | no | no | Tiles show crop/stage/acres only (`view-model.ts:72-88`, `farm-board.tsx:93-159`); `selected-entity.tsx:13-42` shows a one-line summary |
| Scout soybeans | yes | yes | no | `Scout a field` chore (`action-catalog.ts:82-90`); `scout_field` in the Manual tool browser; output text in the Inbox |
| Spray for aphids ($22/acre) | partial | yes | no | `Spray a field` chore (`action-catalog.ts:72-81`); schema form and dry-run (`action-dialog.tsx`); cost and refusals only in the message |
| Release beneficials | partial | yes | no | `release_beneficials` is a specialist tool under More tools (`action-catalog.ts:624-640`); the species control is a generic form select |
| Beneficials tray (species, role, cost) | no | no | no | No component lists beneficial species or their roles; nothing reads `beneficialReleases` from the scout payload |
| Beneficial-harm warning before spraying | no | no | no | `spray_field` prices pollinator/bee hazard, not beneficial suppression; no UI shows the beneficial delta |
| Pressure gauge and threshold | no | no | no | Scout `epidemiology` is nested and only visible in the Inbox raw JSON (`manager.ts:243-258`, `842-856`) |
| Treatment compare (spray / beneficials / wait) | no | no | no | Three separate forms, no shared comparison |
| Resistance meter | no | no | no | `resistance` is a primitive in scout output at best shown as an Inbox detail |
| 420 degree-day advisory | no | no | no | Engine advisory exists (`field-work-advisory.ts`) but has no UI |
| Harvest attribution and sale | partial | partial | no | `TurnResultView` summaries (`protocol.ts:681-688`); aggregated lots in Holdings (`holdings-card.tsx`); generic `Sell product` (`action-catalog.ts:311-316`) |
| Pest encyclopedia | no | no | no | Records is a flat id list (`records-dialog.tsx:20-30`); pest profiles are not entities |
| AI explanation of the beneficial-versus-spray choice | no | no | no | `AIScreen.tsx` shows job logs; `RunDetail.tsx` has replay/timeline/transcript, not pest decisions |

## Gaps

- No pressure/threshold visual: the scout result already computes the threshold decision, but only prose and raw JSON reach the student.
- The beneficials tray does not exist: species, "what it eats", availability, release cost and suppression are not shown anywhere, and the release form gives no indication that it is resistance-safe.
- No beneficial-harm warning on the spray path, so the central trade-off of the prompt is invisible.
- No resistance meter or mode history before the next spray.
- No harvest attribution; the lot's settled grade and the aphid decision are never connected.
- No alert copy like "Aphids crossed the economic threshold on Field 3" with an action, and no automation guard ("never spray when suppression is above X%").
- No pest encyclopedia, no empty state, and no advisory styling for the degree-day band.

## Proposed UX

- **Field health card**: an "Aphid" chip with pressure and a small beneficial icon strip; the chip opens the aphid drawer.
- **Aphid drawer**: pressure bar with threshold notch; stage strip; **Advisory** 420-degree-day panel; a **Beneficial lineup** with one row per species (icon, "eats aphids", availability, release cost, "no resistance cost") and a Release button; treatment compare cards for Spray ($22/acre, 80%, resistance up, "beneficials −Y%"), Beneficials (cost, suppression, no resistance) and Wait (free, up to 20% loss).
- **Spray confirmation**: an extra "This spray will also reduce your beneficials by about Y%" panel with the current suppression meter before/after, alongside cost × acres, window, PHI and resistance delta.
- **Resistance meter**: "Same-mode sprays: 2 - resistance rising", with the mode history.
- **Harvest attribution**: "Aphids cut this lot by X bu - estimated" beside the settled grade, on the lot row and the sale panel.
- **Beneficials tray** in Holdings: the four species cards with role, cost and a release shortcut into the drawer.
- **Alert card**: "Aphids crossed the economic threshold on Field 3 - treat or release beneficials within 5 days", with Scout, Release and Treat buttons.
- Primary flow: map → soybean field → aphid chip → drawer → compare spray vs beneficials → confirm with harm warning → field card updates → harvest attribution → sale.

## Data and server needs

- Add `FieldPestView` (profile, pressure, threshold, stage, degree days, resistance, beneficial suppression and releases) and a `BeneficialView` catalog (id, name, target guilds, role text, cost/acre, availability) to `TurnContext`.
- Add `beneficialDeltaPct` and `resistanceDelta` to the spray preview so the harm warning is honest rather than hard-coded.
- Add `LossAttributionView` per lot (attributed bu/grade, basis, settled grade).
- Protocol: `PestPressureView`, `BeneficialView`, `TreatmentOptionView`, `ResistanceView`; `PreviewResult` needs structured sections rather than primitive-only `details` (`protocol.ts:690-697`).
- Routes: `GET /api/sessions/:id/beneficials`, `GET /api/sessions/:id/fields/:fieldId/pests`; the alert subscription can persist in session UI state until a server route exists.
- Redactions: `redactSeeds` (`observation.ts:22-36`) strips seed-related keys; pest history must be projected from field scouting state, and Records skips `market`/`climate`/`evidence` (`records.ts:15-29`) so it cannot serve as the atlas.

## Accessibility

- Full keyboard path, with focus moved into the drawer and returned to the field card.
- Status is icon + word + bar pattern; the pressure animation becomes a static delta under reduced motion.
- Beneficial icons have text labels and screen-reader descriptions; counts are integers.
- Units are consistent ($, acres, bu, days, %); the degree-day chart has a text summary.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can diagnose an aphid outbreak and choose spray versus beneficials without opening the raw payload.
- [ ] The threshold decision shows cost ($22/acre), efficacy (80%), max loss (20%) and the expected trade-off.
- [ ] Beneficials visibly suppress pressure and the spray preview shows the beneficial harm.
- [ ] The degree-day band is labelled advisory and never shown as cash.
- [ ] Resistance rises after same-mode sprays and is visible before the next spray.
- [ ] Loss reaches lot grade/yield and every sale outlet.
- [ ] The AI cockpit can explain the beneficial-versus-spray choice.

## Core dependencies (out of scope)

- Aphid pressure math, the 420-degree-day band (advisory-only today) and the threshold formula.
- Beneficial suppression values and the shared suppression floor.
- Resistance constants and the harvest/settlement path.
- Buyer pricing of the settled lot across outlets.
