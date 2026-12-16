# Sheep - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/consequences/animals/06-sheep.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the sheep herd page has a fleece and copper panel, a rotation board, stocking and reserves cards and a mineral safety card with withdrawal and sale-gate rows, but shearing, wool sale, predation, lameness, parasite score and the copper dry run have no complete player flow.

<!-- test-run-evidence:start -->
## Test run evidence

> 2026-12-16 · `ux_playwright/specs/consequences/animals/06-sheep.e2e.ts` · 13 expected · 2 unexpected · 0 flaky · 264 s · seed per test, Guided Farm, slot 1

| Test | Outcome | Evidence |
|---|---|---|
| the Guided Farm reads as plain language, with no JSON or tool names | verified | passed end to end; probe annotation: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS |
| an expensive or irreversible action shows a preview before it is confirmed | verified | passed end to end |
| a turn result is visible in the farm journal and can be inspected | verified | passed end to end |
| The mineral card distinguishes sheep-mineral from cattle mineral-mix and prices or… | gap holds | gap: F-05 and Gate 6 (pass with a pre-dose caveat) - the panel is read-only with one generic mineral projection: no sheep-mineral choice, no cattle mineral-mix warning and no price or block for the wrong feed, and the nightly copper dose uses the whole mineral reserve rather than the copper lot quantity [assertion: Error: expect(locator).toBeVisible() failed] |
| Copper dose stamps and the withdrawal block reach the sale gate | gap holds | gap: F-01 - no copper dose stamp count ("3 of 5") or cap remaining reaches the gate; the copper sale-gate row is a separate read-only panel, not part of the ordered gate, and a tool-path copper death removes head/value without a livestock write-off [assertion: Error: expect(locator).toBeVisible() failed] |
| Parasite load rises with grazing and falls with rest, visibly | UNEXPECTED FAIL | Error: expect(locator).toBeVisible() failed · Locator: getByRole('dialog', { name: 'Farm office' }).getByRole('region', { name: 'Rotation board' }) · Expected: visible · Timeout: 20000ms (artifact: ux_playwright/.campaign/artifacts/chunk-003/consequences-animals-06-sh-bc743-nd-falls-with-rest-visibly-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-003/consequences-animals-06-sh-bc743-nd-falls-with-rest-visibly-/error-context.md) |
| Lameness is graded and reaches the cull and discount path | gap holds | gap: Gate 6 (pass with a pre-dose caveat) - lameness is computed by the engine (lamenessScoreForHerd) but has no row in the desk, so no grade reaches a cull or discount path [assertion: Error: expect(locator).toBeVisible() failed] |
| A dirty or late clip grades down at every wool outlet and cannot be relabeled | gap holds | gap: Gate 8 (partial for wool) and F-02 - there is no wool outlet list and no relabel guard; the fleece grade is shown without its health and fleece-age factors, and wool lots carry no storage quality or post-shear re-grade [assertion: Error: expect(locator).toBeVisible() failed] |
| Predation losses reduce the saleable lamb count and the guardian assignment is visible | gap holds | gap: Gate 4 (partially pass) keeps guardian protection in the engine, but the Protection panel is not in the sheep tab set and no catalog verb assigns a guardian or installs predator control, so neither the loss nor the assignment is visible [assertion: Error: expect(locator).toBeVisible() failed] |
| Records survive the year boundary | gap holds | gap: Gate 5 (pass for health, care, copper, quarantine, shear and debt; partial for wool grade history) - History lists current-session records only; unshorn years, copper stamps, disease and wool lot grade are not carried across the year boundary in the UI [assertion: Error: expect(locator).toBeVisible() failed] |
| The mineral control separates sheep-mineral from cattle mineral-mix, and the copper… | gap holds | gap: Gate 6 (pass with a pre-dose caveat) - the copper risk check is a generic tool form with no sheep-versus-cattle mineral choice and no dose-against-cap result before commit [assertion: Error: expect(locator).toBeVisible() failed] |
| Paddock, dog, wool lot and buyer fields are pickers with context; no id is typed | gap holds | gap: no paddock, dog, wool lot or buyer picker exists on the sheep flow, and the herd board still prints raw engine identifiers [assertion: Error: expect(locator).toBeVisible() failed] |
| The shear receipt carries the clip id, grade and kg, and the wool sale receipt the… | gap holds | gap: F-02 and Gate 9 (partial) - the Wool tab is read-only: no Shear button, no wool lot picker and no clip receipt with the clip id, grade and kg, and no wool sale receipt [assertion: Error: expect(locator).toBeVisible() failed] |
| The sheep page at 360 px has no horizontal overflow and 44 px action targets | UNEXPECTED FAIL | Error: expect(received).toBe(expected) // Object.is equality · Expected: "HOUSING_CAP_EXCEEDED" · Received: "TOOL_FAILED" · 241 \| ]); (artifact: ux_playwright/.campaign/artifacts/chunk-003/consequences-animals-06-sh-0a735-w-and-44-px-action-targets-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-003/consequences-animals-06-sh-0a735-w-and-44-px-action-targets-/error-context.md) |
| Axe reports no serious/critical violations with the mineral and wool dialogs open | gap holds | gap: there is no wool dialog to open; the Wool tab is read-only and not even offered to the opening flock [assertion: Error: expect(locator).toBeVisible() failed] |

- **New truth** - Probe annotation on `the Guided Farm reads as plain language, with no JSON or tool names`: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS
- **New truth** - `Parasite load rises with grazing and falls with rest, visibly` fails before its gap marker: Error: expect(locator).toBeVisible() failed · Locator: getByRole('dialog', { name: 'Farm office' }).getByRole('region', { name: 'Rotation board' }) · Expected: visible · Timeout: 20000ms.
- **New truth** - `The sheep page at 360 px has no horizontal overflow and 44 px action targets` fails before its gap marker: Error: expect(received).toBe(expected) // Object.is equality · Expected: "HOUSING_CAP_EXCEEDED" · Received: "TOOL_FAILED" · 241 | ]);.



### Notes

- Buying 6 beef head through the turn API is refused with `TOOL_FAILED` -> `VALIDATION_ERROR` -> `INVARIANT_VIOLATION: farm state embeds 6 catalog object reference(s)`; reproduced on a fresh server with no browser.
- The 360 px test expects `HOUSING_CAP_EXCEEDED` but receives `TOOL_FAILED`; the same mismatch appears on the feedlot, layer, broiler, sheep, swine and guardian-dog specs, so the cap refusal is not reachable behind the invariant.
- `Parasite load rises with grazing and falls with rest, visibly` fails before its gap marker: `getByRole('region', { name: 'Rotation board' })` is not found in the Farm office dialog after 20 s; the Animals desk instead shows a `Pasture` section reading `No pasture on the farm yet. Lease grazing acres, then assign them to a field so the herd has something to rotate through.`
<!-- test-run-evidence:end -->

## What the prompt asks for

- See the baseline: herd ids, head, health, care ages, grazing and rest state, mineral stamps, shear year, diagnostics, quarantine and withdrawal, guardian assignments, predation controls, opening NAV.
- Name the trigger: overgrazing or skipped rest, a skipped hoof or parasite check, cattle mineral-mix fed to sheep, overcrowding, dirty fleece, an unshorn year, predator pressure.
- Feel the first effect: health, welfare, parasite score, copper dose stamps, fleece condition and mortality debt change visibly.
- Watch it compound: parasite gain, foot lameness, copper dose accumulation toward the per-head cap, health and survival decline, fleece degradation and debt under clear bounds.
- See it spread: the lamb crop, neighbouring paddocks and herds, guardian dogs, water and fence, shared labour, buyers and processors all pay for one bad paddock.
- Find it again after the year boundary: unshorn years, copper stamps and withdrawal, disease, quarantine, parasite score, wool lot grade and debt.
- Act on the first warning: a flock card naming cause, severity, affected ids, deadline and the enabling action before the loss is irreversible.
- Recover at a real cost: graze and rest, hoof and parasite checks, switch to sheep-mineral, treat, cull, shear, dispose - charged once and bounded, residual damage kept.
- Face the buyer: sick, copper-withdrawn or out-of-condition stock is refused or downgraded, and a dirty clip grades down at every wool outlet.
- Reconcile: inventory removal, cash, receivables, liabilities and NAV exactly once.

## Current UX support

Legend: yes = a dedicated surface exists today; partial = reachable through a generic form, record dump or single-value gauge; no = nothing in the dashboard reads it.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Flock header: head, condition, health, parasite score, lameness, shear year | partial | partial | no | `SpeciesHeader` sheep facts `herd-plan.ts:1879-1888`; `herdSections` `herd-plan.ts:227-334`; `WoolPanel` `animals-desk.tsx:1156-1238` |
| Grazing card: residual height, rest days, parasite load, next paddock | yes | partial | no | `RotationBoard` `animals-desk.tsx:2241-2387`; `StockingCard` `animals-desk.tsx:2389-2460`; `ReservesCard` `animals-desk.tsx:2462-2497`; `parasiteLoadForHerd` `livestock-husbandry.ts:999-1035` |
| Mineral card: sheep vs cattle mineral, copper stamps, withdrawal | partial | partial | no | `MineralsPanel` `animals-desk.tsx:704-860`; copper projection `herd-plan.ts:1353-1426`; `COPPER_DOSING_PER_HEAD_CAP` `livestock-nutrition.ts:111` |
| Copper risk dry run before commit | partial | partial | no | `assess-copper` verb `action-catalog.ts:538-549`; panel is read-only and consumes no lot `animals-desk.tsx:854-857` |
| Health board: lameness, parasites, quarantine, treatment | partial | partial | no | Disease chip `animals-desk.tsx:2149-2154`; `lamenessScoreForHerd` `livestock-husbandry.ts:2136-2160`; `footbathOrdinalFor` `livestock-husbandry.ts:129-157`; no lameness or parasite row in the desk |
| Wool clip card: clip id, grade, kg, buyer multipliers | partial | partial | no | `WoolPanel` grade, fleece age and annual clip `animals-desk.tsx:1160-1184`; `woolReadout` `herd-plan.ts:1290-1300`; `fleeceConditionGrade` `livestock-husbandry.ts:1966-2005`; `applyWoolClip` `livestock-husbandry.ts:2037` |
| Shear action and receipt | partial | partial | no | `husbandry-shear` verb `action-catalog.ts:612-621`; `shearingYield` `livestock-husbandry.ts:1827-1842`; `WOOL_CENTS_PER_LB` `animal-enterprises.ts:31`; no action in the Wool tab |
| Predation card: risk, guardian cover, uncollected carcasses | no | partial | no | `ProtectionPanel` `animals-desk.tsx:1331-1377` is not in the sheep tab set `herd-plan.ts:1072-1088`; `assignGuardian` `predation.ts:308`, `predationProtectionEffect` `predation.ts:481-534`; no guardian verb in the catalog |
| Sale gate: carcass grade, refusal, release | partial | partial | partial | `saleGate` `herd-plan.ts:853-916`; copper sale gate `animals-desk.tsx:829-846`; `SaleGateBanner` `sale-gate-banner.tsx:35-99`; `sheepCarcassGrade` `livestock-processing.ts:402` |
| Year-boundary carry-over | no | no | no | History tab is current-session records only `animals-desk.tsx:2022-2028` |
| Empty state and purchase path | partial | n/a | n/a | Generic "No herds on the farm yet." `animals-desk.tsx:2945-2946` |
| Receipt and reconciliation | partial | partial | no | Preview/receipt stages `action-dialog.tsx:86`, `action-dialog.tsx:427-443` |

## Gaps

- The Wool tab is read-only. It shows grade, fleece age and whether the annual clip was taken (`animals-desk.tsx:1160-1184`) but offers no Shear button, no wool lot picker and no clip receipt, even though `husbandry-shear` is a catalog verb (`action-catalog.ts:612-621`) and `applyWoolClip` mints exactly one `WOOL-<year>-<herd>` lot (`livestock-husbandry.ts:2037-2110`).
- The fleece grade is shown without its factors. `fleeceConditionGrade` takes the minimum of the health band and the fleece age band (`livestock-husbandry.ts:1966-2005`), so a player cannot tell whether health or a late shear cost the grade.
- Copper safety is split across the Health and Sell tabs (`animals-desk.tsx:1977`, `animals-desk.tsx:2015`), not the Wool tab where the fleece lives; the card is explicitly read-only (`animals-desk.tsx:854-857`) and the `assess-copper` dry run is only a generic form (`action-catalog.ts:538-549`).
- Parasite score and lameness are absent from the flock page. The paddock board shows a parasite band (`animals-desk.tsx:2345-2348`), but `lamenessScoreForHerd` (`livestock-husbandry.ts:2136-2160`) and the flock's own parasite score have no row; the panel says FAMACHA is not published (`animals-desk.tsx:1232-1235`).
- Predation has no sheep surface. `ProtectionPanel` (`animals-desk.tsx:1331-1377`) is not among the sheep tabs (`herd-plan.ts:1072-1088`), and no catalog verb assigns a guardian or installs predator control even though the engine has `assignGuardian` (`predation.ts:308`) and a protection effect (`predation.ts:481-534`).
- The hoof and parasite check actions do not exist as care verbs; `husbandry-deworm` is the closest (`action-catalog.ts:602-611`), and `footbathOrdinalFor` has no button (`livestock-husbandry.ts:129-157`).
- The copper risk readout is passive: dose, toxic threshold and margin are listed (`animals-desk.tsx:719-743`), but there is no dry run showing the dose against the cap before a mineral commit.
- The wool quote is not previewed; the sale multiplies `WOOL_CENTS_PER_LB` by the grade (`animal-enterprises.ts:31`) and settles later, with no estimate label in the desk.
- The empty state is generic (`animals-desk.tsx:2945-2946`) instead of naming pasture and sheep mineral as prerequisites.

## Proposed UX

- **Entry:** Animals desk -> Herd board -> the ewe flock card -> Herd page. The card shows head, condition chip, parasite chip and one care badge.
- **Flock header:** head, condition, health, parasite score with its band, lameness grade, shear year and a "clip due" badge.
- **Grazing card (first tab):** residual height, rest days, parasite load, the next paddock with the reason, and rotate/rest buttons with a receipt.
- **Mineral card:** sheep-mineral first and cattle mineral-mix shown as copper-risky with its per-head dose; copper stamps "3 of 5", the cap remaining and the withdrawal countdown; an Assess copper risk dry run that shows the dose against the cap before any commit.
- **Health board:** lameness grade with the footbath history, parasite score with the last check, quarantine, and treatment with withdrawal.
- **Wool card:** the clip year, the grade estimate with its health and fleece-age factors, kilograms estimate, and a Shear button that previews the clip and ends on a receipt with clip id, grade and kg; then the wool lot with buyer multipliers and a sale estimate.
- **Predation card:** risk band, guardian cover (dog name, fitness, walk freshness), uncollected carcasses, and an Assign guardian picker plus a Dispose action.
- **Sale gate:** carcass grade estimate, copper withdrawal in words, refusal code and the release action as a button.
- **Receipt:** mineral application shows stamps added and cap remaining; shear shows clip id, grade and kg; a wool sale shows grade, kg and settled price; a refused carcass keeps the withdrawal and release path.

## Data and server needs

- Add a wool-clip action to the herd page (not just the tool catalog) and return the clip lot id, grade and kilograms on the receipt; `applyWoolClip` already owns one-clip-one-lot (`livestock-husbandry.ts:2037`).
- Publish the fleece grade factors (health band and fleece-age band) beside the grade (`livestock-husbandry.ts:1966-2005`).
- Carry parasite score and lameness grade from `parasiteLoadForHerd` (`livestock-husbandry.ts:999`) and `lamenessScoreForHerd` (`livestock-husbandry.ts:2136`) into the flock observation.
- Project predation risk, guardian cover and uncollected carcasses for sheep, not only the guardian dog's own page (`observe-views.ts` predation view).
- Add the copper dry-run result to the mineral panel before commit, using the same projection as the `assess_copper_risk` tool (`action-catalog.ts:538-549`).
- Keep the autonomy label; `farm-summary.tsx:305` renders `Guided Farm · <autonomy>`.

## Accessibility

- Keyboard: flock board -> Herd page -> tablist (Arrow/Home/End, `animals-desk.tsx:1853-1871`) -> action -> confirm; the dialog traps focus and Escape backs out (`action-dialog.tsx:217-224`).
- Parasite, lameness, copper and withdrawal stay icon + text; copper stamps read as text ("3 of 5"), not a colour band (`animals-desk.tsx:180-186`).
- Numbers carry head, kg, cm, days and dollars with `tabular-nums` (`animals-desk.tsx:214-223`).
- Action buttons are `size="sm"` at 28 px (`button.tsx:25`), below the 44 px target for shear and mineral.
- At 360 px the mineral and wool cards stack with no horizontal scroll; the shared `LineTable` is two columns (`animals-desk.tsx:326-367`) and needs a one-column fallback.
- Reduced motion: fleece and condition gauges settle instantly; no flashing on a predator event.

## Player mental model and learnability

- **Prerequisites:** sheep graze and need rest, sheep are copper-sensitive, and wool is graded.
- **Likely misconception:** "any mineral is fine." The mineral card must separate sheep-mineral from cattle mineral-mix and show the copper stamps before commit.
- **First success:** a rest rotation that lowers the parasite score and a clean hoof check.
- **Teaching order:** graze and rest -> hoof and parasite -> mineral and copper -> lameness -> disease -> shear and wool -> predation -> sale.
- **Safe practice:** practice mode; the copper risk check is a dry run; a sale is previewed.

## Usability risks

- **Cattle mineral is fed to sheep** - prevention: the mineral picker filters to sheep-mineral and warns before mineral-mix; recovery: assess copper risk, switch, wait out the withdrawal.
- **A dirty clip is relabeled premium** - prevention: the wool card shows the fleece grade and the buyer multiplier; recovery: shear clean and accept the downgrade.
- **An unshorn year is forgotten** - prevention: the flock header shows the shear year and a due badge; recovery: shear late and accept the lower grade.
- **Trust risk: wool and cull quotes are estimates until settlement** - prevention: label the estimate and the factors; recovery: the ticket shows the final grade.
- **The copper dry run is skipped and the wrong mineral commits** - prevention: the mineral confirm repeats the dose stamps and the withdrawal consequence until acknowledged; recovery: switch back, run the assessment, wait out the withdrawal.
- **A dirty clip is mistaken for a premium clip** - prevention: the wool card shows the grade estimate with its factors before the shear; recovery: the wool ticket shows the final grade and multiplier.

## Emotional experience and pacing

- **Before:** the calm of a flock on pasture.
- **During:** seasonal work, then a copper or predator card that raises the stakes.
- **After:** satisfaction at a good clip, or a hard cull decision.
- **Peak and ending:** shearing day is the peak; the wool ticket is the ending. Remove tedium, keep the seasonal weight.

## Juice and feedback moments

- **Shearing** (level 3): the fleece comes off and the clip weight settles; reduced motion: static clip; sound: shears, opt-in.
- **Parasite check** (level 1): the score updates; reduced motion: static score; sound: none.
- **Guardian at work** (level 2): the dog settles by the flock and the predation risk drops; reduced motion: static card; sound: one bark, opt-in.
- **Wool settles** (level 3): grade, kilograms and price land on one ticket; reduced motion: final ticket; sound: quiet.

## Open questions

- Should the player see per-ewe copper stamps or only the flock total?
- How much should a guardian dog be a creature versus a modifier?
- Should an unshorn year be a hard gate or a soft grade penalty?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The mineral card distinguishes sheep-mineral from cattle mineral-mix and prices or blocks the wrong feed.
- [ ] Copper dose stamps and the withdrawal block reach the sale gate.
- [ ] Parasite load rises with grazing and falls with rest, visibly.
- [ ] Lameness is graded and reaches the cull and discount path.
- [ ] A dirty or late clip grades down at every wool outlet and cannot be relabeled.
- [ ] Predation losses reduce the saleable lamb count and the guardian assignment is visible.
- [ ] Records survive the year boundary.
- [ ] The mineral control separates sheep-mineral from cattle mineral-mix, and the copper risk dry run shows the dose against the cap before commit.
- [ ] Paddock, dog, wool lot and buyer fields are pickers with context; no id is typed.
- [ ] The shear receipt carries the clip id, grade and kg, and the wool sale receipt the settled price.
- [ ] The sheep page at 360 px has no horizontal overflow and 44 px action targets.
- [ ] Axe reports no serious/critical violations with the mineral and wool dialogs open.

## Core dependencies (out of scope)

- Grazing, parasite, copper and lameness models are engine calibration; the UI displays them.
- Wool and carcass grades, copper thresholds and buyer gates are engine/catalog truth.
- Settlement and NAV are engine settlement; the UI reconciles but never recomputes.
