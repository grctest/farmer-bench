# Lacewing release - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/beneficial-02-lacewing.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the engine knows lacewing as a two-target, 2,200¢/acre, 35-day release against soybean aphid and corn rootworm, but the dashboard has no coverage matrix, no target chips and no target filter; a release appears only as a generic record row after the fact.

## What the prompt asks for

- Lacewing presented as a two-target beneficial: soybean aphid and corn rootworm, 2,200¢/acre, 35 days, provisional 0.3 efficacy.
- Multi-target value legible: both target chips, which targets are actually present, and that one release covers both.
- Lifecycle visible: active badge, days remaining, suppression band, expiry and the six-release cap.
- Cost preview as per-acre × acres, compared with the cheapest spray covering the same targets.
- Release linked to later scouting and harvest quality.
- Protection from silent mistakes: wrong field, no matching pest, duplicate, no cash, cap.
- Guided card "Two pests in Field 5", planner highlighting lacewing when both targets are present, countdown card, expiry reminder.
- Manual: shop beneficials, Pests tab history, More Tools entries, plan-queue batching.
- AI cockpit: scouting data, chosen species, two-target rationale, cost and follow-up scouting.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Two-target species metadata | no | no | no | `targetPestIds: ['soybean_aphid','corn_rootworm']` only in engine (`beneficials.ts:33-40`); absent from `DeskViews` (`protocol.ts:931-962`) |
| Coverage matrix | no | no | no | no beneficial view model; pest desk groups unrelated records (`pest-desk.tsx:675-699`) |
| Target filter in the picker | no | no | no | no picker exists; release is a specialist form (`field-work.ts:1720-1798`) |
| Target presence in the field | partial | partial | no | pest profiles per field (`observation.ts:841-882`); no link to a beneficial |
| Both target chips on the active card | no | no | no | record row joins `targets` as text (`pest-desk.tsx:604-606`, `pest-plan.ts:429-448`) |
| Days remaining and expiry date | partial | partial | no | stored `untilDay` (`beneficials.ts:196-201`); shown only if a record field matches (`pest-plan.ts:479-488`) |
| Suppression band, provisional | partial | partial | no | parsed from free text (`pest-plan.ts:483-486`); no provenance line |
| Six-release cap | no | no | no | enforced in `beneficials.ts:151-154`; no count in UI |
| Duplicate same-day guard | no | no | no | `field-work.ts:1744-1758`; no copy in `language.ts:5-31` |
| Per-acre × acres total | partial | partial | partial | post-hoc parsing (`pest-plan.ts:451-501`); no pre-commit preview |
| Spray comparison on same targets | no | partial | no | triage rows (`pest-triage-wizard.tsx:276-282`); no duration or target breadth |
| Batch release across fields | no | partial | partial | plan queue exists; `release_beneficials` is a specialist action (`action-catalog.ts:1248-1266`) |
| Post-release scouting link | no | no | no | scout returns active releases (`field-work.ts:993`); no UI link |
| Harvest-quality link | no | no | no | harvest attribution has no release reference (`harvest-attribution.ts`) |
| Guided suggestion / reminder | no | no | no | only a pest-scout suggestion (`suggestions.ts:158-170`) |

Legend: yes = a dedicated working surface; partial = a generic or read-only surface covers part of it; no = nothing in the dashboard presents it.

## Gaps

- The two-target story cannot be told. The client never receives `targetPestIds` or species names (`protocol.ts:1191-1219`), and no component renders target chips for a beneficial.
- No coverage matrix exists, so a player comparing lacewing with a single-target species or a spray has no target-breadth column; the triage wizard only lists existing release records (`pest-triage-wizard.tsx:161-174`).
- There is no target filter or "scouting is stale" state; the release form accepts any `beneficialId` string and only the engine rejects an incompatible crop after submit (`beneficials.ts:141-143`, `field-work.ts:1732-1738`).
- The active card loses the two-target meaning: `beneficialRelease` keeps a deduplicated `targets` array from any `target|pest|species` field (`pest-plan.ts:429-448`) and the row prints it as one comma line (`pest-desk.tsx:604-606`).
- Expiry is ambiguous at year end: `untilDay` is `min(365, day + persistenceDays)` (`beneficials.ts:198-201`), so a late-season 35-day release is shorter and winter-kills; the UI has no copy for that.
- Cap, duplicate and incompatibility rejections are raw codes with no plain-language mapping (`language.ts:5-31`).
- No batch preview exists: each field's cost and cap would have to be shown separately before one submitted round, and the plan queue does not group releases by field.
- Post-release scouting is not annotated: `scout_field` reports `beneficialReleases` in its result (`field-work.ts:993`), but the desk record keeps only one pressure value (`field-work.ts:917-957`).

## Proposed UX

- **Coverage matrix (planner):** rows `Lacewing`, `Lady beetles`, `Parasitic wasp`, `Spray - aphicide`, `Spray - soil insecticide`; columns `Soybean aphid`, `Corn rootworm`; text checks `covered` / `-`; then `¢/acre`, `days`, `band (provisional)`. Lacewing shows two checks when both pests are present, one check plus `not present here` otherwise.
- **Planner header sentence:** "Lacewing covers 2 of the 2 pests found in Field 5 - one release, 35 days."
- **Release dialog:** field and acres, `2,200¢/ac x 38 ac = 83,600¢`, cap meter `1 of 6`, `Active until day 219 (35 days)`, and the note "Suppression applies to each covered target while the field still has it."
- **Active card:** `Lacewing - soybean aphid + corn rootworm - 21 of 35 days - band 0.30 (provisional) - active`, with `Scout to check`.
- **Target filter chips** above the picker: selecting `Corn rootworm` keeps only species covering it; non-covering rows say why in one line.
- **Batch preview:** a table of fields with `acres`, `total`, `cap before -> after`, and a grand total before one submit.
- **History table:** species, both targets, released/expires dates, cost paid, observed pressure change after expiry.
- **Empty state:** "No releases on this field. Lacewings cover soybean aphid and corn rootworm for 35 days."
- **Primary flow:** scout -> two-pest card -> matrix -> dialog with cap -> confirm -> both chips -> rescout before expiry -> re-release or rotate.

## Data and server needs

- Add a `beneficials` block to `DeskViews` (`protocol.ts:931-962`) with species rows (name, target pest ids and display names, efficacy, provenance id, cents/acre, persistence) and per-field releases (id, targets, days remaining, suppression, status, expiry day) from `BENEFICIAL_PROFILES` and `activeBeneficialReleaseView` (`beneficials.ts:24-57,250-280`).
- Expose field pest presence by guild so the matrix can distinguish `covered` from `not present`; `pestDeskView` already lists crop profiles per field (`observation.ts:841-882`) but not pest ids or pressure.
- Include cap count and nearest expiry per field (`beneficials.ts:63,151-154`).
- Return preview fields from `release_beneficials`: acres, cents/acre, total, expiry date, cap before/after, suppression per covered target (`field-work.ts:1770-1794`).
- Keep `weeds`, `insects`, `disease` and `expectedLossPct` in the scout record so the follow-up can show which target fell (`field-work.ts:969-1005` vs the collapsed entry at `:917-957`).
- Map `INCOMPATIBLE_BENEFICIAL`, `RECORD_CAP_EXCEEDED` and `DUPLICATE_RELEASE` in `language.ts:5-31`.

## Accessibility

- The matrix is a real table with `<th>` headers and text check marks ("covered" / "not present"), not colour or icon alone, and is keyboard navigable.
- Prices always carry units and show `¢/acre` and total together; numbers are tabular.
- Target chips use full pest names at AA contrast.
- The countdown is both an expiry date and days remaining, readable by a screen reader.
- Reduced motion disables the badge pulse and pressure-bar tween; nothing is lost.

## Player mental model and learnability

- **Prerequisites:** the student can scout a field and read a pest list with severity.
- **Likely misconception:** one beneficial per pest. The matrix must show two checks for lacewing when both pests are present.
- **First success:** scout a field with both pests, release lacewing once, and see both target chips on the active card.
- **Teaching order:** scouting both pests, the matrix, the per-acre total, then the 35-day window and cap.
- **Safe practice:** the two-target framing appears only after both pests have been seen, so the first release stays simple.

## Usability risks

- **Releasing where targets are stale** - prevention: the planner disables lacewing with "scouting is stale" and a `Scout again` button; recovery: fresh scouting re-enables it.
- **Missing the cap or a duplicate** - prevention: the meter and today's releases show before confirm; recovery: the error lists releases and the nearest expiry with no charge.
- **Assuming both targets are always covered** - prevention: the dialog says coverage applies to targets the field still has; recovery: the active card shows both chips and the band.
- **Confusing a two-target release with double suppression** - prevention: the band is shown per target, not summed; recovery: post-release scouting shows each pressure separately.

## Emotional experience and pacing

- **Before:** the puzzle of two problems in one field.
- **During:** the satisfaction of one choice covering both.
- **After:** patience - 35 days is long enough to doubt, so reminders matter.
- **Peak and ending:** the first scouting with both pressures down is the peak; the expiry decision (re-release or rotate) is the ending.

## Juice and feedback moments

- **Coverage matrix reveal** (level 1): two check marks settle on the lacewing row; reduced motion: instant checks; sound: none.
- **Release confirm** (level 2): the active card slides in with `35 days`; reduced motion: instant card; sound: none.
- **Post-release scouting** (level 2): both pest bars update beside the release that was active; reduced motion: instant bars; sound: none.

## Open questions

- Does the two-target message land better as a matrix or as one sentence?
- Do students scout again before expiry, or forget the release entirely?
- Is a 0.3 provisional band discouraging enough that students never choose lacewing over a spray?

## Acceptance criteria

- [ ] A student can identify which two pests lacewing covers and whether both are present.
- [ ] The total cost is shown before confirmation with the per-acre basis.
- [ ] Active releases list both targets, days remaining and suppression.
- [ ] The cap and duplicate rules are explained and non-destructive.
- [ ] Expiry is visible and expired releases stay in history.
- [ ] The spray comparison covers cost, duration and target breadth.
- [ ] The post-release scouting result is linked to the release in the journal.

## Core dependencies (out of scope)

- Suppression math, pest-pressure modelling and harvest settlement are core-owned (`beneficials.ts:335-383`); the UI presents the provisional band and observed outcomes.
- Beneficial product rows do not exist in the catalog, so purchasing is cash-only until real lots exist (`beneficials.ts:68-74`).

## Progress (2026-12-13)

- **Ledger:** Partially supported · in-progress (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-05-livestock-and-wildlife.md`):
  - pond/wildlife/beneficial cards
  - shop species cards
- **Still open** (this report's own Gaps):
  - The two-target story cannot be told. The client never receives `targetPestIds` or species names (`protocol.ts:1191-1219`), and no component renders target chips for a beneficial. - _likely addressed - verify_ (wave: "pond/wildlife/beneficial cards")
  - No coverage matrix exists, so a player comparing lacewing with a single-target species or a spray has no target-breadth column; the triage wizard only lists existing release records (`pest-triage-wizard.tsx:161-174`). - still open
  - There is no target filter or "scouting is stale" state; the release form accepts any `beneficialId` string and only the engine rejects an incompatible crop after submit (`beneficials.ts:141-143`, `field-work.ts:1732-1738`). - _likely addressed - verify_ (wave: "pond/wildlife/beneficial cards")
  - The active card loses the two-target meaning: `beneficialRelease` keeps a deduplicated `targets` array from any `target|pest|species` field (`pest-plan.ts:429-448`) and the row prints it as one comma line (`pest-desk.tsx:604-606`). - _likely addressed - verify_ (wave: "pond/wildlife/beneficial cards")
  - Expiry is ambiguous at year end: `untilDay` is `min(365, day + persistenceDays)` (`beneficials.ts:198-201`), so a late-season 35-day release is shorter and winter-kills; the UI has no copy for that. - _likely addressed - verify_ (wave: "pond/wildlife/beneficial cards")
  - Cap, duplicate and incompatibility rejections are raw codes with no plain-language mapping (`language.ts:5-31`). - still open
  - No batch preview exists: each field's cost and cap would have to be shown separately before one submitted round, and the plan queue does not group releases by field. - still open
  - Post-release scouting is not annotated: `scout_field` reports `beneficialReleases` in its result (`field-work.ts:993`), but the desk record keeps only one pressure value (`field-work.ts:917-957`). - _likely addressed - verify_ (wave: "pond/wildlife/beneficial cards")
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
