# Regenerative no-till / cover-crop crop farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/22-regenerative-no-till-cover-crop-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - tillage policy and soil amendments are guided chores, the Crop desk shows nutrient gauges, pH, amendment slots, rotation history and a cover-mix row, but cover planting and termination are specialist tools and there is no Soil desk, cover-age/credit card, plan-versus-actual view or season soil trend.

## What the prompt asks for

- Read the field first: rotation, pH, nutrients, water, tillage policy and cover status before any seed goes in.
- Set the policy: choose no-till or strip-till, see what it changes, and know a till pass can be refused.
- Plan honestly: record a crop plan whose assumptions stay separate from realized ledger costs.
- Feed the soil: order cover seed and amendments, apply within caps, and know when each slow effect will show.
- Tend with the cover in mind: competition for water and nitrogen, work windows and label gates.
- Terminate at the right age: take the nitrogen credit and residue, or get a useful refusal when a till order violates the policy.
- Harvest and sell: see rotation, cover and amendment effects reach grade and value, then repeat a second cycle and compare.
- Screens: a Soil desk with Field, Cover, Amendments, Plan and Season tabs; the field card with soil and rotation strips; suggestion cards; journal and inbox results.
- Accessibility: full keyboard path, no color-only state, units, text summaries for charts, reduced motion, explained jargon.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Soil desk with Field, Cover, Amendments, Plan, Season tabs | no | no | no | `office-dialog.tsx:53-189` has Crops and Fields desks but no Soil desk; records and tools are generic lists |
| Field header: rotation, pH, N-P-K, water, tillage chip, cover chip, amendment chips | partial | partial | partial | `crop-desk.tsx:340-430` nutrient gauges and pH from `input-plan.ts:204-290`; `crop-plan.ts:71-170` stress chips include Tillage (`:161-163`) but cap at 7 (`:55`), so tillage can be truncated; no cover chip |
| Set tillage policy with a meaningful preview | partial | yes | partial | `action-catalog.ts:190-198` `tillage` -> `set_tillage_system`; the `ActionDialog` preview is generic and shows no residue, fuel or compaction change; `tillage-policy.ts:13-63` owns the policy table |
| No-till refusal explained with two valid paths | no | partial | partial | `tillage-policy.ts:86-104` `tillageConflictReason` / `tillageSystemForbids`; no policy card explains it before the refusal |
| Record a crop plan separate from ledger actuals | no | partial | partial | `season-plan.ts:30-109` `cropPlan` is a pre-submit wizard summary, not a persisted plan; no Plan tab or variance line |
| Order cover seed and plant a companion cover | partial | yes | partial | `order-input` is guided (`action-catalog.ts:418-424`); `plant_intercrop` (`intercropping.ts:26`) is specialist-only |
| Cover age, minimum termination age and N-credit range | partial | partial | partial | `field-pass-planner.tsx:170-200` `CoverMixRow` shows stage, kg/ha biomass, service credit and the termination window from `field-ops-plan.ts:190-217`; no age countdown or credit range |
| Terminate cover for the credit | no | yes | partial | `terminate_intercrop` (`intercropping.ts:89`) has no guided verb and no termination preview |
| Amendments with cost, cap remaining and effect date | partial | yes | partial | `amend` action (`action-catalog.ts:181-188`); `crop-desk.tsx:430-470` shows `amendmentSlots` text and records with "until day"; no "shows up in N days" |
| Rotation history and its quality effect | yes | yes | partial | `crop-desk.tsx:1047-1064` renders accepted/rejected, penalty factor and first reason from `desks.crop.fieldHistory` |
| Harvest effects from cover and amendments attributed | partial | partial | partial | `crop-desk.tsx:575-735` Field performance names linked causes and says it is not a final loss number; no cover or amendment attribution |
| Season view of cover seed, amendments, field work and sale | partial | partial | no | `season-recap.ts:139-163` is generic money plus score; no enterprise or soil trend view |

Legend: yes = the requirement is directly supported; partial = the data or a fragment exists but the player-facing surface is incomplete; no = absent.

## Gaps

- `src/_astro/src/components/game/office-dialog.tsx` has no Soil desk, so Field, Cover, Amendments, Plan and Season tabs do not exist.
- `src/_astro/src/game/action-catalog.ts` has no cover verbs; `plant_intercrop`, `terminate_intercrop` and `graze_cover_crop` are reachable only as specialist tools by name.
- `crop-desk.tsx` shows gauges, pH, amendment slots and rotation, but no cover panel with species, planting date, age, days to minimum termination age, nitrogen-credit range or residue estimate.
- The cover-mix row is buried in the stone/weed pass planner (`crop-desk.tsx:1077-1094`) rather than the field card, and the tillage chip is seventh in a capped chip list (`crop-plan.ts:55`), so it disappears on a busy field.
- `input-plan.ts:347-400` reports slot use, but no per-amendment "effect appears in N days" or where to see it.
- No tillage policy card explaining residue, fuel, wear and compaction, or the refusal rule; the chip only names the current system.
- No plan-versus-actual component with separate "your assumptions" and "ledger actual" columns and a variance line or an honest "cannot attribute" state.
- No season view of cover seed, amendments, field work and storage against sale, or a soil trend across seasons.
- `suggestions.ts:97-341` cannot raise "the cover is 3 days from its termination credit".

## Proposed UX

- **Soil desk:** tabs Field, Cover, Amendments, Plan, Season, with a header that keeps rotation strip, pH, N-P-K, soil water, tillage chip, cover chip and active amendment chips visible. The tillage and cover chips get their own row so they are never truncated by stress chips.
- **Field:** rotation strip (last four crops with year), pH and nutrient gauges, soil water band, and a tillage card that explains residue, fuel, wear and compaction for each system and states plainly that a till pass can be refused.
- **Cover:** species, planted date, age, a countdown to the minimum termination age, an expected nitrogen-credit range labelled estimate, residue estimate, and a Terminate button whose preview shows the credit range and what settles it.
- **Amendments:** each product with cost, cap remaining, slow effect and "shows up in N days - see the soil history table".
- **Plan:** two columns, "your assumptions" and "ledger actual", with a variance line or "cannot attribute this variance to the field".
- **Season:** cover seed, amendments, field work and storage against sale, plus a soil trend chart with a text summary and a table toggle.
- **Primary flow:** field card -> Soil desk -> Cover -> plant cover (preview seed cost and competition) -> watch age -> terminate (preview credit range) -> amendment -> harvest -> Plan vs actual.

## Data and server needs

- Add a typed `SoilDeskView` under `DeskViews` (`protocol.ts:931-962`) with fields (rotation, pH, nutrients, water, tillage), covers (species, age, minimum age, credit range, residue), amendments (cost, cap, effect day) and plan/actual rows.
- Project `intercropping.ts`, `tillage-policy.ts` and `soil-amendments.ts` state rather than relying on regex over generic records; `coverMix` is already in the field observation (`observe.ts:1020-1035`).
- Extend `PreviewResult.details` (`protocol.ts:1240-1248`) for tillage changes and termination with residue, compaction, fuel and nitrogen-credit range; label the credit as an estimate.
- Add guided verbs for `plant_intercrop`, `terminate_intercrop` and `graze_cover_crop` in `action-catalog.ts`.
- Add an honest unavailable state when variance attribution is not supported.
- Keep `redactSeeds`; cover and amendment ids and dates must survive redaction.

## Accessibility

- Keyboard path: map -> field -> Soil desk -> tab -> dialog -> confirm; `useFocusTrap` covers the office and action dialogs (`office-dialog.tsx:305`).
- No color-only state: cover, amendment, rotation and tillage each carry an icon and a word.
- Units always: kg/ha, pH, %, mm, $/ac, bu/ac; tabular figures for money.
- The soil trend and rotation strip need text summaries and table toggles.
- Reduced motion removes cover-spread and count-up animations; final numbers remain.
- 8th-grade copy; "nitrogen credit", "residue", "inoculant" and "termination" explained on first use via `glossary.ts` (Cover crop and Compost already exist at `glossary.ts:65,416`).

## Player mental model and learnability

- **Prerequisites:** cover crops feed nitrogen and hold soil; amendments act slowly; tillage changes residue and compaction; rotation affects crop quality.
- **Likely misconception:** "A cover crop means free nitrogen right now." The credit comes at termination and depends on age and biomass - the cover card must show age, minimum and a range, never a promise.
- **First success:** planting a cover and watching it appear on the field card.
- **Teaching order:** read the field -> set the tillage policy -> plant a cover -> terminate for the credit -> apply an amendment -> compare the harvest.
- **Safe practice:** practice mode; termination previews the credit; a policy change previews its effects before confirm.

## Usability risks

- **The cover is terminated too early for the credit** - prevention: age, minimum and credit estimate on the card; recovery: wait and terminate later.
- **The plan budget is read as actual money** - prevention: "your assumptions" and "ledger actual" as separate columns with distinct styling; recovery: the variance line or an honest unavailable state.
- **A tillage refusal reads as a bug** - prevention: the refusal names the policy and offers two valid paths; recovery: change the policy with a preview, or terminate the cover.
- **Trust risk: an amendment's effect is too vague to verify** - prevention: each amendment says when its effect will appear and where to see it; recovery: the soil history table.

## Emotional experience and pacing

- **Before:** stewardship and curiosity - the field as something you build rather than mine.
- **During:** a patient, observant rhythm, with small discoveries in the soil numbers.
- **After:** quiet pride when the soil moves in the right direction; humility when the season does not cooperate.
- **Peak and ending:** the termination credit is the peak; the two-cycle comparison is the ending. Invisible effects must never feel arbitrary.

## Juice and feedback moments

- **Cover established** (level 2): the cover layer spreads across the field tile; reduced motion: the final tile; sound: a soft rustle, opt-in.
- **Termination credit** (level 2): the nitrogen-credit line settles from its range to a value; reduced motion: final value; sound: none.
- **Amendment applied** (level 1): the chip appears with its "shows up in N days" note; reduced motion: static chip; sound: none.
- **Two-cycle comparison** (level 3): the two seasons settle side by side with the soil trend; reduced motion: final table; sound: a warm chime, opt-in.

## Open questions

- How long should an amendment's effect take before a student can feel it in the numbers?
- Should the plan-versus-actual view lead with variance dollars or with yield?
- Is the cover age countdown enough teaching for the nitrogen credit, or does it need a worked example?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The tillage policy is visible on the field and persists across operations.
- [ ] A till order on a no-till field is refused with two valid alternatives.
- [ ] A cover shows its age, minimum termination age and a nitrogen-credit range labelled as an estimate.
- [ ] Amendments show cost, cap remaining and when the effect will appear.
- [ ] The plan view separates assumptions from ledger actuals, and a variance that cannot be attributed says so.
- [ ] Rotation history is visible and its quality effect is explained at planting.
- [ ] Harvest effects from cover and amendments are attributed in the lot passport.
- [ ] The season view reconciles cover seed, amendments, field work and sale.

## Core dependencies (out of scope)

- Nitrogen credit, uptake and slow-release curves are engine models (`intercropping.ts`, `soil-amendments.ts`); the UI displays their results.
- Tillage effects on residue, compaction, fuel and wear are engine rules (`tillage-policy.ts`).
- Intercrop profiles and amendment caps are catalog truth.
- Rotation quality factors are engine authority.
- Plan variance attribution may be unavailable; the UI must show an honest unavailable state rather than a wrong number.

## Progress (2026-12-13)

- **Ledger:** Partially supported - open (`gameplay_ux_reports/LEDGER.json`).
- **Delivered since the report** (from `gameplay_ux_reports/_rerun/partials/partial_plan_of_attack-14-scenario-personas-enterprises.md`): unified sale-gate banner across livestock/milk/flower/grain; field-card primitive; workspace tabs; ~75 code sentences.
- **Still open:**
  - `src/_astro/src/components/game/office-dialog.tsx` has no Soil desk, so Field, Cover, Amendments, Plan and Season tabs do not exist.
  - `src/_astro/src/game/action-catalog.ts` has no cover verbs; `plant_intercrop`, `terminate_intercrop` and `graze_cover_crop` are reachable only as specialist tools by name.
  - `crop-desk.tsx` shows gauges, pH, amendment slots and rotation, but no cover panel with species, planting date, age, days to minimum termination age, nitrogen-credit range or residue estimate.
  - The cover-mix row is buried in the stone/weed pass planner (`crop-desk.tsx:1077-1094`) rather than the field card, and the tillage chip is seventh in a capped chip list (`crop-plan.ts:55`), so it disappears on a busy field. - likely addressed - verify
  - `input-plan.ts:347-400` reports slot use, but no per-amendment "effect appears in N days" or where to see it.
  - No tillage policy card explaining residue, fuel, wear and compaction, or the refusal rule; the chip only names the current system.
  - No plan-versus-actual component with separate "your assumptions" and "ledger actual" columns and a variance line or an honest "cannot attribute" state.
  - No season view of cover seed, amendments, field work and storage against sale, or a soil trend across seasons.
  - `suggestions.ts:97-341` cannot raise "the cover is 3 days from its termination credit".
- **Verification:** wave audit only; this doc was not re-checked against source in this pass.
