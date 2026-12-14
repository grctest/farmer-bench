# Parasitic wasp release - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/beneficial-03-parasitic-wasp.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the engine has a corn-rootworm-only, 2,600¢/acre, 25-day wasp with the highest efficacy band, but the UI cannot explain the specialist trade-off: there is no field eligibility list, no wasp-versus-lacewing strip and no short-window reminder.

## What the prompt asks for

- The wasp presented honestly: corn rootworm only, 2,600¢/acre, 25 days, provisional 0.4 efficacy (highest).
- The specialist trade-off clear: highest efficacy and price, narrowest target, shortest window, so timing matters more.
- Corn fields with rootworm guided; mismatched fields refused with a reason, never silently.
- The 25-day countdown, suppression band, expiry and six-release cap kept visible.
- Cost preview and comparison with lacewing (broader, cheaper, longer, lower efficacy) and with a soil or foliar spray.
- Release linked to scouting and harvest quality.
- Guided card "Rootworm in Field 2", planner recommendation at heavy pressure, countdown card, expiry reminder.
- Manual: shop beneficials, Pests tab, More Tools entries, release history.
- AI cockpit: field scouting, target check, chosen species, 25-day window and the follow-up pressure reading.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Specialist species metadata | no | no | no | `parasitic_wasp` profile (`beneficials.ts:41-48`); not projected (`protocol.ts:931-962`) |
| Corn-only eligibility explained | no | no | no | engine gate `beneficialTargetsCrop` (`beneficials.ts:141-143,316-326`); tool returns only `{fieldId, beneficialId}` on failure (`field-work.ts:1795`) |
| Wasp vs lacewing comparison | no | no | no | no comparison surface; triage rows only list existing releases (`pest-triage-wizard.tsx:161-174`) |
| 25-day countdown and expiry date | partial | partial | no | `untilDay` stored (`beneficials.ts:196-201`); rendered only if a record field matches (`pest-plan.ts:479-488`) |
| Short-window reminder | no | no | no | no reminder in `suggestions.ts` or `hints.ts` |
| Suppression band, provisional | partial | partial | no | free-text parse (`pest-plan.ts:483-486`) |
| Six-release cap | no | no | no | engine-only (`beneficials.ts:151-154`) |
| Duplicate same-day release | no | no | no | engine-only (`field-work.ts:1744-1758`) |
| Per-acre × acres total before commit | partial | partial | partial | parsed after the fact (`pest-plan.ts:451-501`) |
| Re-release after expiry | no | partial | partial | generic form again (`field-work.ts:1720-1798`); history row has no action |
| Post-release scouting link | no | no | no | scout reports active releases (`field-work.ts:993`); no UI joins them |
| Harvest-quality link | no | no | no | no release reference in `harvest-attribution.ts` |

Legend: yes = a dedicated working surface; partial = a generic or read-only surface covers part of it; no = nothing in the dashboard presents it.

## Gaps

- The specialist identity is invisible. Nothing in the client knows the wasp targets only corn rootworm, costs 2,600¢/acre, lasts 25 days or has the top band (`beneficials.ts:41-48`); `TurnContext` carries no beneficial data (`protocol.ts:1191-1219`).
- Wrong-crop refusals are mute. The engine returns `INCOMPATIBLE_BENEFICIAL` (`beneficials.ts:141-143`) and the tool forwards only ids (`field-work.ts:1795`), so no "wasp targets corn rootworm only" sentence or lacewing suggestion is possible without new data.
- There is no field eligibility list and no crop filter; the release form lists fields generically through `fieldChoices` (`pest-triage-wizard.tsx:83-89`).
- No comparison strip exists to teach "best when" against lacewing or a rootworm spray.
- The short window is not treated as urgent: no expiry-date emphasis, no reminder with days to spare, no `Scout now` / `Release again` pair.
- The cap, duplicate and expiry paths have no copy in `language.ts:5-31` (`RECORD_CAP_EXCEEDED`, `DUPLICATE_RELEASE`).
- History rows are not actionable and do not carry an observed outcome.
- The AI trace shows the tool call name but not the target check or the short-window decision (`decision-trace-panel.tsx:114-150`).

## Proposed UX

- **Rootworm pressure card (Guided Farm):** `Corn rootworm - heavy in Field 2`, severity word and trend, with `Treat` as the primary verb.
- **Specialist comparison strip:** a real table - rows `Parasitic wasp`, `Lacewing`, `Rootworm spray`; columns `Targets`, `¢/acre`, `Days`, `Band`, `Best when`.
  - Wasp: `corn rootworm`, `2,600¢`, `25 days`, `0.40 provisional`, "heavy rootworm in corn, treated soon".
  - Lacewing: `aphid + rootworm`, `2,200¢`, `35 days`, `0.30`, "two pests, longer cover".
- **Field eligibility list:** corn fields with rootworm are selectable; others are shown with `Wasp targets corn rootworm only` and a `Scout` link. No silent disable.
- **Release dialog:** corn summary, acres, `2,600¢/ac x 30 ac = 78,000¢`, cap meter `0 of 6`, `Active until day 198 (25 days)`, and a warning chip `Short window - scout within 20 days`.
- **Active card:** `Parasitic wasp - corn rootworm - 18 of 25 days - band 0.40 (provisional) - active`, with `Scout now`.
- **Expiry reminder:** arrives 5 days before expiry with `Scout now` and `Release again`, and the expiry date.
- **History:** expired rows keep species, target, cost paid, observed pressure after expiry and a `Release again` button.
- **Empty state:** "No wasps active. They last 25 days, so release close to when you scout rootworm."
- **Primary flow:** scout corn -> rootworm card -> comparison strip -> eligible field -> total and window -> confirm -> countdown -> scout -> re-release or rotate.

## Data and server needs

- Add a `beneficials` block to `DeskViews` (`protocol.ts:931-962`) with wasp name, target pest id/name, efficacy, provenance id, cents/acre and persistence, plus per-field active releases and expiry (`beneficials.ts:24-57,250-280`).
- Return a refusal reason from `release_beneficials`: `INCOMPATIBLE_BENEFICIAL` should include the target ids and the crop, and which other beneficial covers a pest present in the field (`field-work.ts:1795` currently drops it).
- Expose field pest presence per guild so the eligibility list is derived, not guessed (`observation.ts:841-882`).
- Project cap count and nearest expiry per field (`beneficials.ts:63,151-154`).
- Return preview fields on success: acres, cents/acre, total, expiry date, cap before/after, suppression per target (`field-work.ts:1770-1794`).
- Map `INCOMPATIBLE_BENEFICIAL`, `RECORD_CAP_EXCEEDED`, `DUPLICATE_RELEASE` and `NO_ACTIVE_CROP` in `language.ts:5-31`.

## Accessibility

- The specialist strip is a real table with text headers; target chips use full pest names.
- Efficacy always reads `provisional 0.40` with provenance, never a bare number.
- The countdown is an expiry date plus days remaining, announced as text.
- Units are consistent (`¢/acre`, total `¢`); numbers use tabular figures.
- Reduced motion removes pulses and bar tweens; the comparison and countdown stay identical.

## Player mental model and learnability

- **Prerequisites:** the student knows corn can host rootworm and that corn is not the only crop on the farm.
- **Likely misconception:** all beneficials fit all fields. The eligibility list must explain the corn-only rule in words.
- **First success:** scout a corn field with rootworm, release wasps, and see the 25-day countdown with the top band.
- **Teaching order:** rootworm scouting, the wasp-versus-lacewing trade-off, the per-acre total, short-window timing, then the cap.
- **Safe practice:** the first release is guided after rootworm is found, with the lacewing comparison visible.

## Usability risks

- **Releasing on the wrong crop or pest** - prevention: only corn fields with rootworm are selectable and others are explained; recovery: the mismatch message suggests lacewing if another covered pest is present.
- **Missing the short window** - prevention: expiry date plus a reminder with days to spare; recovery: `Scout now` or `Release again` from the reminder.
- **Choosing on price alone** - prevention: the strip shows targets, duration and band beside cost; recovery: the "best when" hint reframes the choice.
- **Treating the top band as a guarantee** - prevention: the band is labelled provisional and the floor is explained; recovery: post-release scouting shows the actual pressure.

## Emotional experience and pacing

- **Before:** a serious problem - heavy rootworm in corn.
- **During:** precision - the specialist is expensive, so the choice feels weighty.
- **After:** vindication if pressure drops within 25 days, or a lesson about timing.
- **Peak and ending:** the in-window pressure reading is the peak; the expiry decision is the ending. Remove regret by showing the "best when" hint before the buy.

## Juice and feedback moments

- **Release confirm** (level 2): the active card shows `18 of 25 days left` counting down; reduced motion: date only; sound: none.
- **Specialist comparison** (level 1): wasp, lacewing and spray rows align on cost, duration and band; reduced motion: same table; sound: none.
- **Expiry warning** (level 1): a calm reminder with two actions; reduced motion: same; sound: none.

## Open questions

- Is 25 days too short for a student to scout, see the result and decide?
- Does the wasp's higher band justify the higher price in student perception?
- Would a "release close to scouting" hint be enough, or should the window start at the scouting date?

## Acceptance criteria

- [ ] A student can tell that the wasp targets only corn rootworm, lasts 25 days and costs 2,600¢/acre.
- [ ] Fields without rootworm are refused with a clear reason and a next action.
- [ ] Total cost and expiry date are shown before confirmation.
- [ ] Active releases show days remaining and suppression band.
- [ ] The comparison with lacewing teaches the specialist trade-off.
- [ ] Cap, duplicate and expiry paths are non-destructive and recoverable.
- [ ] The post-release scouting result is linked to the release.

## Core dependencies (out of scope)

- Suppression, pest pressure and harvest settlement are core-owned (`beneficials.ts:335-383`); the UI displays the provisional band and observed results.
- Cash-only purchasing is a catalog limitation; lot selection belongs in the UI only when real beneficial lots exist (`beneficials.ts:68-74`).

## Progress (2026-12-13)

- **Ledger:** Partially supported · in-progress (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-05-livestock-and-wildlife.md`):
  - pond/wildlife/beneficial cards
  - shop species cards
- **Still open** (this report's own Gaps):
  - The specialist identity is invisible. Nothing in the client knows the wasp targets only corn rootworm, costs 2,600¢/acre, lasts 25 days or has the top band (`beneficials.ts:41-48`); `TurnContext` carries no beneficial data (`protocol.ts:1191-1219`). - _likely addressed - verify_ (wave: "pond/wildlife/beneficial cards")
  - Wrong-crop refusals are mute. The engine returns `INCOMPATIBLE_BENEFICIAL` (`beneficials.ts:141-143`) and the tool forwards only ids (`field-work.ts:1795`), so no "wasp targets corn rootworm only" sentence or lacewing suggestion is possible without new data. - _likely addressed - verify_ (wave: "pond/wildlife/beneficial cards")
  - There is no field eligibility list and no crop filter; the release form lists fields generically through `fieldChoices` (`pest-triage-wizard.tsx:83-89`). - still open
  - No comparison strip exists to teach "best when" against lacewing or a rootworm spray. - still open
  - The short window is not treated as urgent: no expiry-date emphasis, no reminder with days to spare, no `Scout now` / `Release again` pair. - still open
  - The cap, duplicate and expiry paths have no copy in `language.ts:5-31` (`RECORD_CAP_EXCEEDED`, `DUPLICATE_RELEASE`). - still open
  - History rows are not actionable and do not carry an observed outcome. - still open
  - The AI trace shows the tool call name but not the target check or the short-window decision (`decision-trace-panel.tsx:114-150`). - still open
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
