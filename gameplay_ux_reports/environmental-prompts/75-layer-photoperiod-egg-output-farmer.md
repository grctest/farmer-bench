# Layer photoperiod egg output - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/75-layer-photoperiod-egg-output-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported. The engine owns a real light programme (8-18 hours, a stimulatory point at 14), a light-driven lay multiplier, molt suppression with a 45-day recovery and next-action alerts; the Animals desk shows the photoperiod, the multiplier, molt state and guided light/molt actions, but there is no slider with the stimulatory marker, no daily cost (the engine charges none), no shell quality or grade split on the egg panel, no nightly lot line, and no production curve.

<!-- test-run-evidence:start -->
## Test run evidence

> 2026-12-16 · `ux_playwright/specs/environmental-prompts/75-layer-photoperiod-egg-output-farmer.e2e.ts` · 10 expected · 4 unexpected · 0 flaky · 184 s · seed per test, Guided Farm, slot 1

| Test | Outcome | Evidence |
|---|---|---|
| the Guided Farm reads as plain language, with no JSON or tool names | verified | passed end to end; probe annotation: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS |
| an expensive or irreversible action shows a preview before it is confirmed | verified | passed end to end |
| a turn result is visible in the farm journal and can be inspected | verified | passed end to end |
| The flock card shows light hours, lay multiplier and molt state before the egg count | UNEXPECTED FAIL | Error: expect(locator).toBeVisible() failed · Locator: getByRole('dialog', { name: 'Farm office' }).getByRole('region', { name: 'Eggs' }).getByText('Lay multiplier') · Expected: visible · Error: strict mode violation: getByRole('dialog', { name: 'Farm office' }).getByRole('region', { name: 'Eggs' }).getByText('Lay multiplier') resolved to 2 elements: (artifact: ux_playwright/.campaign/artifacts/chunk-027/environmental-prompts-75-l-11aba-state-before-the-egg-count-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-027/environmental-prompts-75-l-11aba-state-before-the-egg-count-/error-context.md) |
| The light programme persists on the flock and shows its daily cost | gap holds | gap: no light programme panel exists; the "Set layer lighting" tool form shows no daily cost and no persisted value readback, and LPE-01: the engine charges no lighting cost at all (setLayerLightProgram returns costCents 0 and posts no ledger entry) [assertion: Error: expect(locator).toBeVisible() failed] |
| The nightly egg lot posts once and reconciles to the multiplier and molt state | gap holds | gap: the journal has no nightly egg lot entry reconciling its count to the lay multiplier and molt state - the panel shows a running count and the collect tool, not one settled lot per night with a receipt; LPE-05: advanceLayerProgramNight posts no eggs, the livestock tick accrues them and collect_eggs mints the lot once per day, while molt suppression sits outside layerLayMultiplier [assertion: Error: expect(locator).toBeVisible() failed] |
| Shell quality names its drivers (feed, health) | gap holds | gap: no shell-quality readout exists, so its feed and health drivers are never named - shell quality is published per batch and never rendered; LPE-06: shellQualityPct only changes at registration, placement, molt and recovery, so feed and health never move it [assertion: Error: expect(locator).toBeVisible() failed] |
| The stimulatory point is marked so more light is not assumed to always help | gap holds | gap: the light panel does not exist, so the stimulatory point (14 h) is never marked on any track; STIMULATORY_LIGHT_HOURS = 14 with the clamped light factor is engine truth no surface draws [assertion: Error: expect(locator).toBeVisible() failed] |
| No raw tool name, JSON or flock id appears on the light panel; the flock is a picker… | gap holds | gap: there is no light panel; flock cards print raw herd ids in mono and the light form targets a raw herd id input, with the next step printed as a tool name [assertion: Error: expect(locator).toHaveCount(expected) failed] |
| Hours are bounded to the programme range, unit-labelled and defaulted to the persisted… | gap holds | gap: no light-hours slider or numeric input is surfaced with the programme bounds, a unit chip or a persisted default; the schema is a bare hours number, so the engine's 8-18 refusal is the first feedback [assertion: Error: expect(locator).toBeVisible() failed] |
| The panel shows current and expected multiplier (as a range), daily cost and the… | UNEXPECTED FAIL | Error: expect(locator).toBeVisible() failed · Locator: getByRole('dialog', { name: 'Farm office' }).getByRole('region', { name: 'Eggs' }).getByText('Lay multiplier') · Expected: visible · Error: strict mode violation: getByRole('dialog', { name: 'Farm office' }).getByRole('region', { name: 'Eggs' }).getByText('Lay multiplier') resolved to 2 elements: (artifact: ux_playwright/.campaign/artifacts/chunk-027/environmental-prompts-75-l-115dc--settled-values-afterwards-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-027/environmental-prompts-75-l-115dc--settled-values-afterwards-/error-context.md) |
| Yesterday's settled count and tomorrow's estimate are visually distinct; an unpublished… | UNEXPECTED FAIL | Error: expect(locator).toBeVisible() failed · Locator: getByRole('dialog', { name: 'Farm office' }).getByRole('region', { name: 'Eggs' }).getByText('Eggs ready') · Expected: visible · Error: strict mode violation: getByRole('dialog', { name: 'Farm office' }).getByRole('region', { name: 'Eggs' }).getByText('Eggs ready') resolved to 2 elements: (artifact: ux_playwright/.campaign/artifacts/chunk-027/environmental-prompts-75-l-f8d01-ows-not-available-not-zero-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-027/environmental-prompts-75-l-f8d01-ows-not-available-not-zero-/error-context.md) |
| At 360 px there is no horizontal overflow, targets are 44 px, and axe is clean with the… | UNEXPECTED FAIL | Error: no serious or critical axe violations · expect(received).toEqual(expected) // deep equality · - Expected - 1 · + Received + 3 (artifact: ux_playwright/.campaign/artifacts/chunk-027/environmental-prompts-75-l-01ca5--with-the-light-panel-open-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-027/environmental-prompts-75-l-01ca5--with-the-light-panel-open-/error-context.md) |
| A test names the behaviour: the light value persists on the flock, the nightly lot… | gap holds | gap: no light value can be persisted, no nightly lot is shown reconciling to it, and nothing marks a double-post guard; LPE-05: the once-per-day guard lives in collect_eggs, not in the Night write the prompt names [assertion: Error: expect(locator).toBeVisible() failed] |

- **New truth** - Probe annotation on `the Guided Farm reads as plain language, with no JSON or tool names`: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS
- **New truth** - `The flock card shows light hours, lay multiplier and molt state before the egg count` fails before its gap marker: Error: expect(locator).toBeVisible() failed · Locator: getByRole('dialog', { name: 'Farm office' }).getByRole('region', { name: 'Eggs' }).getByText('Lay multiplier') · Expected: visible · Error: strict mode violation: getByRole('dialog', { name: 'Farm office' }).getByRole('region', { name: 'Eggs' }).getByText('Lay multiplier') resolved to 2 elements:.
- **New truth** - `The panel shows current and expected multiplier (as a range), daily cost and the…` fails before its gap marker: Error: expect(locator).toBeVisible() failed · Locator: getByRole('dialog', { name: 'Farm office' }).getByRole('region', { name: 'Eggs' }).getByText('Lay multiplier') · Expected: visible · Error: strict mode violation: getByRole('dialog', { name: 'Farm office' }).getByRole('region', { name: 'Eggs' }).getByText('Lay multiplier') resolved to 2 elements:.
- **New truth** - `Yesterday's settled count and tomorrow's estimate are visually distinct; an unpublished…` fails before its gap marker: Error: expect(locator).toBeVisible() failed · Locator: getByRole('dialog', { name: 'Farm office' }).getByRole('region', { name: 'Eggs' }).getByText('Eggs ready') · Expected: visible · Error: strict mode violation: getByRole('dialog', { name: 'Farm office' }).getByRole('region', { name: 'Eggs' }).getByText('Eggs ready') resolved to 2 elements:.
- **New truth** - `At 360 px there is no horizontal overflow, targets are 44 px, and axe is clean with the…` fails before its gap marker: Error: no serious or critical axe violations · expect(received).toEqual(expected) // deep equality · - Expected - 1 · + Received + 3.



### Notes

- Strict-mode ambiguity in the Eggs region (3 tests): `getByText('Lay multiplier')` (2 tests) and `getByText('Eggs ready')` (1 test) each resolved to 2 elements - the `<th scope="row">` rowheader plus the footnote `<p class="text-[11px] text-muted-foreground">Eggs per hen per day is not published; the engine…</p>`.
- Axe violation with the light panel open at 360 px: `color-contrast: Elements must meet minimum color contrast ratio thresholds` (from `axeClean` at ../support/probes.ts:240).
<!-- test-run-evidence:end -->

## What the prompt asks for

- A flock card with light hours, the lay multiplier and molt state before any egg count appears.
- A light programme that is a real action: bounded hours, a daily running cost, a persisted value the flock remembers.
- The lay response as a factor on the daily count, with the stimulatory point marked and no claim beyond what the engine gives.
- A nightly egg lot that posts once with count, grade and shell quality, and never double-posts.
- A season view comparing maintained light, short days and a molt so the curve is taught, not just a number.
- A slider and numeric input kept in sync, both keyboard-operable, defaulting to the persisted setting.
- A molt with its welfare preconditions, and recovery explained.
- Warnings: hours near the maximum, molt without welfare, low feed quality hurting shells, and a multiplier that has not moved yet ("may take days").
- An in-dialog receipt: flock, hours before -> after, multiplier before -> after as an estimate, daily cost.
- Accessibility: text plus icon for molt and light state, tabular figures, 360 px stacking, 44 px targets, axe clean.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Flock card: light, multiplier, molt before eggs | partial | partial | yes | The Egg panel lists eggs first, then the flock rows: photoperiod, days to molt, molt recovery (`animals-desk.tsx:877-930`); `herdDetailView` publishes the flock and egg-lay blocks (`observe-views.ts:4089-4154`). |
| Light programme persisted, bounded, with cost | partial | partial | yes | `setLayerLightProgram` persists hours and validates 8-18 (`poultry.ts:527-575`); `costCents` is always 0 (`poultry.ts:563-574`), and the guided `poultry-light` action carries `hours` and `batch_id` (`action-catalog.ts:952-963`). |
| Stimulatory point marked, flat curve shown | no | no | partial | `STIMULATORY_LIGHT_HOURS = 14` with a clamped light factor (`poultry.ts:42,641-655`) is never drawn; the engine alert names 14 h (`poultry.ts:985-990`). |
| Slider and numeric input in sync | no | no | no | No `manage_poultry` field hints exist in `action-fields.ts`, so the form renders the schema's bare `hours: { type: 'number' }` (`tools/registry/poultry.ts:33-48`). |
| Lay multiplier applied to the count | partial | partial | partial | The panel shows `Lay multiplier x...` beside `Eggs ready` (`animals-desk.tsx:883-885`) but no arithmetic or range; `layerProductionFactor` weights batches (`poultry.ts:686-720`). |
| Nightly egg lot: count, grade, shell, once | partial | partial | partial | Eggs accrue as `uncollectedEggs` with laying head and multiplier (`observe-alerts.ts:4246-4264`); no grade split or shell quality is shown, though `shellQualityPct` is published per batch (`observe-views.ts:4057-4059`). |
| Molt action with welfare checklist | partial | partial | yes | `poultry-molt` action exists (`action-catalog.ts:974-985`); the engine refunds ineligibility by code (`poultry.ts:577-639`), but no checklist or suppression preview is shown. |
| End molt / recovery action | no | no | no | Recovery is automatic after 45 days (`poultry.ts:813-860`); no verb ends it early. |
| Season production curve across regimes | no | no | no | The recap has no layer section (`season-recap.ts:347-450`). |
| Unpublished values honest | partial | partial | partial | The panel says eggs per hen per day is not published (`animals-desk.tsx:927-930`); shell quality, which is published, is not shown. |
| No raw ids or tool names | partial | partial | no | The herd id is a heading (`animals-desk.tsx:1877`) and the next step prints `enablingTool` (`917-925`). |

Legend: yes = a dedicated, labelled surface exists for this mode; partial = the value exists but is raw, buried or unlabelled; no = absent from the mode.

## Gaps

- No marked stimulatory point and no flat curve: a player will push the light to the 18-hour maximum because nothing shows that hours past 14 stop helping (`poultry.ts:42,641-655`).
- The light form is a bare number input with no bounds, default or unit, so the engine's 8-18 refusal is the first feedback (`poultry.ts:530-548`, schema `tools/registry/poultry.ts:33-48`).
- No daily cost exists to show: lighting is free in the engine (`poultry.ts:563-574`); the UI must say `cost not published` rather than invent one.
- Shell quality is published (`observe-views.ts:4057-4059`) but absent from the egg panel, and there is no grade split (`animals-desk.tsx:877-930`).
- No nightly lot line: the panel shows a running count and the collect tool, not one settled lot per night with a receipt.
- The multiplier sits beside the count without being applied to it, and no response lag is explained.
- Molt has no welfare checklist, duration or suppression preview, and recovery has no visible return date.
- No season curve comparing regimes, and the herd id and next-step tool are raw.

## Proposed UX

- **Flock card** for a layer herd: `Layer flock · 240 birds · age band`, then `Light 14 h (of 8-18)`, `Lay multiplier x0.86`, `Molt: none`, all above `Eggs ready 180`.
- **Light panel**: a slider 8-18 with the stimulatory marker at 14 and a numeric input kept in sync (arrow keys, Home/End), `Cost per day: not published`, `Expected lay: x0.86 now -> x0.90-0.95 (est.)` as a labelled range, and `Welfare limit: the flock needs at least 8 dark hours` written under the track.
- **Molt card**: method select, duration, welfare checklist with what is missing and a link to the health action, and `Lay is suppressed during molt and recovery (up to 45 days); expected return day 210 (est.)`.
- **Egg panel**: `Last night 172 eggs (settled)` against `Tonight x0.86 -> about 165 (est.)`, the grade split, and `Shell quality 94% - driven by feed and health` with the drivers named.
- **Journal line** per night: `172 eggs · Grade A 160 · Grade B 12 · shell 94%`, one line with a lot id in the receipt, never two.
- **Molt receipt**: flock, method, cost $25.00, suppression start, expected return.
- **Season curve** in the recap: eggs per day against light hours, with the regimes shaded.
- **Empty state**: `No eggs yet. The first lot posts after the flock reaches laying age.`

## Data and server needs

- A daily lighting cost, if lighting is meant to cost money; until then an explicit `not published` (`poultry.ts:563-574`).
- The stimulatory hours and the light-factor curve as a published constant for the slider marker (`poultry.ts:40-42,641-655`).
- The welfare maximum reason (8 dark hours) as tool data rather than prose the UI invents.
- A grade split and shell quality on the egg lot, or the batch shell quality surfaced from `poultryBatches` (`observe-views.ts:4057-4059`).
- Egg production history for the season curve, with a regime label.
- A nightly lot id so the once-only receipt can be checked.

## Accessibility

- Keyboard: flock card -> Light panel -> slider (arrows, Home/End) or numeric input -> Review -> Confirm; Escape closes and focus returns to the flock card.
- The stimulatory marker is announced as `stimulatory point, 14 hours`.
- Light state, multiplier and molt are text plus icon, never brightness alone; hours, eggs, money and grade use tabular figures; estimates are marked.
- 360 px: the flock card and light panel stack in one column; the slider, markers and grade split fit without horizontal overflow; thumb and Confirm are 44 px.
- Reduced motion: the production curve snaps to its latest point; feather particles are decorative and can be off.
- Plain words for "photoperiod", "stimulatory point", "molt" and "lay multiplier"; axe is clean with the light panel open.

## Player mental model and learnability

- **Prerequisites:** hens need light to lay, they stop laying when they molt, and feed affects the eggs.
- **Likely misconception:** "More light is always better." The marker at 14 h and the flat curve beyond it exist to correct the push to maximum.
- **First success:** setting light to 14 h and seeing the multiplier and the nightly lot rise honestly.
- **Teaching order:** light state -> multiplier -> egg lot -> stimulatory point -> molt, across a few nights.
- **Safe practice:** practice mode with a small flock; light changes are reversible and a molt is previewed with its checks.

## Usability risks

- **The multiplier is displayed but not applied** - prevention: show it as a factor on the count and reconcile the nightly lot to it; recovery: a discrepancy line names the gap instead of hiding it.
- **The egg lot double-posts** - prevention: one lot per night with a receipt and an id; recovery: the journal shows duplicates if they occur.
- **Yesterday's count is read as tomorrow's forecast** - prevention: settled and estimated rows are separated and labelled; recovery: the history table shows actuals against estimates.
- **More light is assumed to keep helping** - prevention: the curve with the stimulatory point; recovery: the recap compares regimes.
- **Hours past the maximum are disabled with no reason** - prevention: the slider stops at 18 and says `welfare maximum - the flock cannot rest below 8 dark hours`; recovery: the refusal is journaled with the health action.
- **The expected multiplier is read as tomorrow's count** - prevention: the response lag is written as "may take days"; recovery: the nightly lot reconciles.
- **An unpublished value is read as zero eggs** - prevention: `not available` instead of 0; recovery: the last settled lot stays visible.

## Emotional experience and pacing

- **Before:** curiosity - a dial to turn and a flock to watch.
- **During:** a calm nightly rhythm with small suspense as the lot posts.
- **After:** satisfaction when the curve bends as the theory said, and patience during a molt.
- **Peak and ending:** the peak is the first night at the stimulatory point with a full lot; the ending is the season curve. Remove opacity: the multiplier should never be a mystery factor.

## Juice and feedback moments

- **Light slider moves** (level 1): the multiplier preview updates with the stimulatory marker visible; reduced motion: numbers update in place; sound: none.
- **Egg lot posts** (level 2): the tray fills and the count settles with the grade split; reduced motion: the final count with a 150 ms highlight; sound: soft clucks, opt-in.
- **Molt begins** (level 2): the molt badge appears and the curve dips, honestly; reduced motion: static badge; sound: none.
- **Season curve completes** (level 3): the curve draws its final segment and the regimes are compared, once; reduced motion: static curve; sound: a short warm tone, opt-in.

## Open questions

- Should the stimulatory point be visible from day one or discovered by experiment?
- How long should the lay response lag behind a light change before it is shown as settling?
- Is a molt better as a player choice or a scheduled event?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The flock card shows light hours, lay multiplier and molt state before the egg count.
- [ ] The light programme persists on the flock and shows its daily cost or an honest `not published`.
- [ ] The nightly egg lot posts once and reconciles to the multiplier and molt state.
- [ ] Shell quality names its drivers (feed, health).
- [ ] The stimulatory point is marked so more light is not assumed to always help.
- [ ] No raw tool name, JSON or flock id appears as the handle; the flock is a picker showing birds, age and molt state.
- [ ] Hours are bounded to the programme range, unit-labelled and defaulted to the persisted setting; slider and number agree.
- [ ] The panel shows current and expected multiplier (as a range), cost and welfare limit before Confirm, and the receipt repeats the settled values.
- [ ] Yesterday's settled count and tomorrow's estimate are visually distinct; an unpublished value shows `not available`, not zero.
- [ ] At 360 px there is no horizontal overflow, targets are 44 px, and axe is clean with the light panel open.
- [ ] A test names the behaviour: the light value persists on the flock, the nightly lot reconciles to the multiplier and molt state, and a second Night pass does not double-post the lot.

## Core dependencies (out of scope)

- The lay multiplier, stimulatory hours, molt suppression and egg settlement are engine behavior (`poultry.ts:40-43,641-655`); the UI displays them.
- The nightly poultry pass owns the egg lot, grade and shell quality; the UI reports them.
- A lighting cost, if wanted, is engine work: the light action currently returns zero cost (`poultry.ts:563-574`).
- Egg revenue and NAV settlement are engine authority; the UI shows the ticket.
