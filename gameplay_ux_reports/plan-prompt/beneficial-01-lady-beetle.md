# Lady beetle release - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/beneficial-01-lady-beetle.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Pest desk already lists lady beetles in a release planner with 1,800¢/acre, 30 days and 35% efficacy, offers a spray-versus-release comparison in the crop-protection drawer for soybean aphid, and the release tool enforces the six-release cap and the same-day duplicate rule; but the active-release card cannot name the species, field, days remaining or amount paid, the cap meter counts releases across the whole farm instead of one field, the efficacy is shown without a provisional tag or suppression floor, and the lot picker offers every inventory lot rather than only beneficial lots.

## What the prompt asks for

- Make lady beetles discoverable as field care with a clear target (soybean aphid), 1,800¢/acre, a 30-day active window and a provisional 0.35 efficacy band with provenance.
- A few guided steps from scouting report to confirmed release, with the per-acre × acres total stated before commitment.
- The release as an ongoing state: active releases on the field, target pest, days remaining, expected suppression and a floor below which suppression never drops.
- Enforce and explain the six-release-per-field cap and the same-day duplicate rule without silent punishment.
- Teach the spray comparison: cost, duration, target breadth, residue and pollinator trade-offs.
- End with a harvest-quality result the player can attribute back to the release.
- A staged release dialog: field picker showing pest pressure, read-only acres, optional source lot only when a beneficial lot exists, the computed total in one sentence, a cap meter ("2 of 6 releases used on this field") and an exact expiry date.
- A pest-pressure card with severity labels and trends, a beneficial picker with target chips and a "provisional estimate" tag, an active-release table sorted by days remaining, and an empty state.
- Before commitment: total, cap count, suppression band with provenance and the spray alternative. After: ledger line, active row, field badge, journal entry, next scouting change and a harvest summary delta.
- A rejected release posts no cash and no inventory and leaves previous releases intact; expiry is deterministic and visible; expired rows stay in history.
- An in-dialog receipt (species, field, total, expiry, release id, or "nothing charged") and a deal line: "40 ac x 1,800¢ = 72,000¢ - covers soybean aphid - expires day 214".
- Unlock at the first scouting report; the first release fully guided; later releases add multiple fields, overlapping species and cap management.
- Failure paths: no cash, no lot, cap reached, duplicate, wrong target, expired - each specific, non-destructive and with a next action.
- Batch staging in the plan queue; a crew duty; AI tool calls with cost and later scouting linked beside them.
- Accessibility: text-labelled cards, real table headers, tabular units, provisional always paired with a source line, data-table alternatives, reduced motion, Escape with a discard guard, 360 px without overflow, 44 px targets, axe clean.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Species offered with target, price, duration and efficacy | partial | partial | no | planner row `pest-desk.tsx:735-780`, catalogue `pest-plan.ts:840-877`, profiles `beneficials.ts:24-60` |
| Provisional tag and provenance for the efficacy band | no | no | no | efficacy printed bare `pest-desk.tsx:741-745`; provenance id exists `beneficials.ts:227-237` but is not projected |
| Suppression floor explained | no | no | no | `MIN_SUPPRESSION = 0.4` `beneficials.ts:66`; no UI copy anywhere in `pest-desk.tsx` |
| Per-acre × acres total before commitment | partial | partial | no | planner shows 1,800¢/ac and 30 d `pest-desk.tsx:741-745`; the release dialog shows no total |
| Field picker with pressure, read-only acres | partial | partial | no | field options are ids only `entity-options.ts:176`; `fieldChoices` defaults missing acres to 0 `entity-choices.ts:58` |
| Optional lot only when a beneficial lot exists | no | no | no | `lotId` is optional `action-fields.ts:331` and lists every inventory lot `entity-options.ts:352-375` |
| Active release table: species, target, days left, band, status | no | partial | no | release card `pest-desk.tsx:660-690`; the release state carries only five fields `field-state.ts:288-294`; engine view `beneficials.ts:250-276` is not projected |
| Six-release cap per field, explained | partial | partial | no | badge counts all releases `pest-desk.tsx:168-175,723-733`; engine cap is per field `beneficials.ts:63,156-158` |
| Same-day duplicate prevented before submit | no | partial | no | engine refuses at the tool `field-work.ts:1745-1757`; message `language.ts:51`; no pre-check in the dialog |
| Expiry visible and expired rows kept | partial | partial | no | expiry alert at ≤3 days `observe-alerts.ts:1132-1149`; card prints "expires day N" when `untilDay` is present `pest-desk.tsx:675-680` |
| Spray comparison with cost, duration, target breadth | partial | no | no | `protectionCompare` `pest-plan.ts:1378-1443` rendered `pest-desk.tsx:1518-1560`; picks the highest-efficacy beneficial, lady beetle for aphids `pest-desk.tsx:1415-1424` |
| Side-by-side beneficial comparison | no | no | no | only wasp versus lacewing, hardcoded `pest-plan.ts:940-967` |
| Harvest result traceable to the release | partial | partial | no | loss attribution from linked records `harvest-attribution.ts:178-260` shown `pest-desk.tsx:260-300`; release record has no harvest link |
| Guided suggestion card from scouting | partial | no | no | generic `pest-scout` suggestion `suggestions.ts:163-180`; tutorial objective `tutorial.ts:157` |
| AI release call with cost and later scouting beside it | no | no | partial | tool-call trace only `decision-trace-panel.tsx:70-90`; `RunDetail.tsx:580` |

Legend: yes = a dedicated working surface; partial = a generic or read-only surface covers part of it; no = nothing in the dashboard presents it.

## Gaps

- The active-release card is nearly empty. `BeneficialRelease` holds only id, beneficialId, releasedYearIndex, releasedDay and untilDay (`field-state.ts:288-294`), so the card shows a raw id and "expires day N" but no species name, field, amount paid or days remaining (`pest-desk.tsx:660-690`). Its "Targets" line prints the raw species id because `linksOf` treats `beneficialId` as a link (`records.ts:180-197`).
- The engine already computes the missing state - days remaining, suppression factor, enabling tool - in `activeBeneficialReleaseView` (`beneficials.ts:250-276`), and it is listed as an advisory observation field (`observe.ts:4250`), but no protocol type or UI consumes it (`protocol.ts`, `observation.ts` have no `beneficialReleases`).
- The cap meter is farm-wide: `releases.length` counts every release record on every field against `maxActivePerField` (`pest-desk.tsx:168-175,723-733`), while the engine cap is per field (`beneficials.ts:63,156-158`). The player can be told "6 of 6 active" when one field holds none.
- The efficacy band has no provisional tag, no source line and no floor explanation; the planner prints `Math.round(row.efficacy * 100)% efficacy` as if settled (`pest-desk.tsx:741-745`), against the prompt's "provisional" requirement.
- The lot picker is dishonest: `lotId` is offered from all inventory lots (`entity-options.ts:352-375`), not just `beneficial:lady_beetle`, so a player can stage a release against an unrelated lot and only learn at submit.
- The release dialog has no total sentence, no cap meter and no expiry date; the planner shows only the catalogue rate, not `acres × rate`.
- Missing acreage reads as zero: `fieldChoices` uses `numberIn(record, ['acres']) ?? 0` (`entity-choices.ts:58`), so a field without an acreage silently looks like 0 acres instead of blocking the release.
- The same-day duplicate is only a post-submit refusal (`field-work.ts:1745-1757`), never an inline warning that the existing release is still active.
- There is no lady-beetle comparison with lacewing or a spray; the only beneficial strip is wasp vs lacewing (`pest-plan.ts:940-967`).
- Expiry is only an alert three days out; the active release has no countdown, no "expiring" chip and no history row for expired releases in the desk.
- The guided flow is a generic "Scout the field" suggestion, not an "Aphids in Field 3 → compare → release" card; the first release is not specially guided beyond the tutorial objective (`tutorial.ts:157`).
- No harvest-quality attribution back to a release: `attributeLosses` only sums factors on linked records (`harvest-attribution.ts:178-260`) and a release record carries no harvest link.

## Proposed UX

- **Pest-pressure card**: `🐞 Soybean aphid · Field 3 · moderate (0.32) ↑ from last scout` with a severity word, a trend arrow and one `What can I do?` button that opens the planner with the field preselected.
- **Beneficial picker card** for lady beetles: name, target chip `Soybean aphid`, `1,800¢/acre`, `30 days`, `0.35 efficacy · provisional estimate` with a one-line provenance (`release band, estimate/low`), and a `Why this one` line when the field shows its target.
- **Release dialog**: field summary (`Field 3 · soybean · 40 ac`), read-only acres, `1,800¢/acre x 40 ac = 72,000¢` as one live sentence, `2 of 6 releases used on this field · next expires day 209`, `Covers soybean aphid · expires day 214 (30 days)`, then an optional lot section that appears only when a `beneficial:lady_beetle` lot exists, labelled with quantity.
- **Cap and duplicate pre-checks**: the Release button is disabled with a visible reason and the alternative (`This field has 6 active releases; the earliest expires day 209` / `You released lady beetles here today - the existing release is still active`), never a silent refusal.
- **Active-release table** on the field: species, target, released, expires, days left, suppression band with floor note, status chip (active / expiring / expired) and a `Scout to check` action; expired rows stay greyed with `Release again`.
- **Plan tray batch**: each field row shows acres, total and cap count with a running grand total, then one submit.
- **Receipt** in the dialog: `Lady beetles · Field 3 · 72,000¢ charged · expires day 214 · release R-12` or `Nothing charged - duplicate release`.
- **Spray comparison** beside the release: cost/acre, duration, target breadth, residue note and pollinator warning when the field is in bloom with hives nearby.
- **Empty state**: "No beneficials active on this field. Scout to see whether a release is worth it."
- Primary flow: scouting card → planner → lady beetle row → field → total and cap → confirm → receipt → active table → later scouting shows the pressure change and the harvest note links back.

## Data and server needs

- Project the per-field `beneficialReleases` view (`beneficials.ts:250-276`, already in the observation at `observe.ts:4250`) through `protocol.ts` and the Pest desk: id, beneficialId, targetPestIds, daysRemaining, suppression, enablingTool, plus `fieldId`.
- Publish the release record's cost, acres and per-acre rate on the record row (the tool returns them at `field-work.ts:1770-1795`) so the card can state what was paid.
- Publish per-field active counts instead of a farm-wide list, or expose `activePerField` from the catalogue slice (`observation.ts:3133-3141`).
- Expose `release_beneficials` lot options filtered by `beneficial:<id>` product, or publish which beneficial lots exist so the picker can hide when none do.
- Publish beneficial inventory lots (product id `beneficial:<id>`, `beneficials.ts:70-82`) in `context.inventoryLots` with quantity and unit.
- Carry the provisional band and provenance id (`beneficials.ts:227-237`) on the catalogue profile so the UI never invents a tag.
- Link harvest lots to the releases active on their field at harvest attribution, or publish a per-field release history the journal can reference.
- AI cockpit: add per-call result fields (cost, release id, suppression after) to the decision trace and a field-scoped pressure series for the later scouting comparison.

## Accessibility

- The beneficial picker is a list of cards with text labels; the selected card is marked with text, not a colour ring (`pest-desk.tsx:652-700` is the model to extend).
- Tables use real headers and right-aligned tabular numbers with units: ¢/acre, ¢ total, days, %.
- Efficacy is always paired with the word "provisional" and the source line; never a bare percentage.
- Any pressure chart has a data-table alternative; the active-release table is itself the alternative.
- Reduced motion removes badge pulses and bar tweens; the expiry chip is static.
- Escape closes the planner and release dialogs with a discard guard, and focus returns to the scouting card.
- At 360 px the cards, cap meter and table rows stack without horizontal overflow; each card and the Release button keep a 44 px target; axe clean with the release dialog open.

## Player mental model and learnability

- **Prerequisites:** the student knows aphids damage crops and that spraying is one response to a pest.
- **Likely misconception:** a beneficial release wipes out the pest. Suppression is floored (`beneficials.ts:66`), so the active-release panel must show a minimum residual pressure in plain words, not just an efficacy number.
- **First success:** scout a soybean field with aphids, compare lady beetles with a spray, release on one field and see the active badge with days remaining.
- **Teaching order:** scouting, reading pressure, comparing treatments, the 1,800¢/acre total, then the 30-day window and the cap.
- **Safe practice:** the first release is fully guided after the first scouting report, and a planned release in the plan tray can be cancelled without charge.

## Usability risks

- **Confirming without seeing the total** - prevention: the dialog states acres times per-acre price as one sentence that updates with the field; recovery: the plan tray allows cancellation before submit.
- **Hitting the six-release cap** - prevention: a per-field meter reads "2 of 6 releases used" with the nearest expiry before confirm; recovery: the refusal links to the release list and the nearest expiry.
- **Duplicate same-day release** - prevention: existing releases appear in the picker and disable the button with the reason; recovery: the duplicate message names the active release and charges nothing.
- **Trusting the efficacy band as exact** - prevention: the band is tagged "provisional estimate" with provenance; recovery: post-release scouting shows the observed change beside the release.
- **A missing acres value read as zero** - prevention: if the field record has no acreage the dialog says "acres not available" and blocks Release; recovery: the field card links to the field detail.
- **A greyed species with no reason** - prevention: each disabled card carries its one-line cause ("no soybean aphid in this field") and a scout action; recovery: "Scout again" refreshes the picker.
- **The cap meter read as remaining budget** - prevention: it says "2 of 6 releases used" with the nearest expiry date; recovery: the release list shows which one expires first.

## Emotional experience and pacing

- **Before:** curiosity - can I solve this without a spray?
- **During:** deliberate choice-making - scouting, comparing, budgeting, with the total always visible.
- **After:** quiet pride if pressure falls, honest reflection if it does not; the seeded outcome is shown, never rounded up.
- **Peak and ending:** the pressure-drop scouting report is the peak; the harvest-quality delta linked back to the release is the ending. Remove gambling - the provisional band must set expectations before the buy.

## Juice and feedback moments

- **Release confirm** (level 2): the active badge pulses onto the field row with days remaining; reduced motion: instant badge; sound: a soft wing flick, opt-in.
- **Pressure falls** (level 2): the pest bar drops a severity label and the release row marks `observed ↓`; reduced motion: instant bar; sound: none.
- **Expiry reminder** (level 1): a calm chip, "expires in N days", with Scout / Release again; reduced motion: the same chip; sound: none.

## Open questions

- Do students understand a floored suppression without a chart, or is the residual-pressure sentence not enough?
- Is the lady beetle's 30-day window long enough for a student to see the effect in one season?
- Should cash-only purchasing be stated up front or only when a lot picker would have shown?

## Acceptance criteria

- [ ] A student can go from a scouting report to a confirmed release without reading JSON or a tool name.
- [ ] The release preview states the per-acre price, the acres and the total before confirmation, and the total updates when the field changes.
- [ ] Active releases are visible with species, target pest, days remaining and suppression band.
- [ ] The six-release cap and same-day duplicate are explained, non-destructive and recoverable, and the cap is counted per field.
- [ ] The efficacy band is labelled provisional with its provenance and the suppression floor is explained.
- [ ] Expired releases remain inspectable in history with the observed outcome.
- [ ] The harvest result can be traced back to the release in the journal.
- [ ] A field with a missing acreage or an unbound lot is explained, not silently released or read as 0.
- [ ] The receipt states the species, field, total charged, expiry and release id, or "nothing charged".
- [ ] At 360 px the planner and release dialog do not overflow horizontally, and axe is clean with the dialog open.
- [ ] A test fails if the release card prints a raw species id as a target, or if a lot picker lists non-beneficial lots.

## Core dependencies (out of scope)

- Pest-pressure modelling, suppression arithmetic and the harvest-quality link live in the core; the UI can only present the profile's provisional band and the observed outcomes.
- A catalog product row for beneficials would be needed for true inventory-based purchasing; until then the UI must state that the release is cash-only rather than showing an empty or unrelated lot picker.
