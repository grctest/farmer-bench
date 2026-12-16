# Barley - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/consequences/crops/11-barley.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the sale lot already shows protein, test weight and moisture, and the harvest gauge applies barley's 15% severe gate, but protein is shown with no malting band, germination and the wet-heading window are invisible, there is no N plan card, no malting-versus-feed gate and no straw panel, so the premium can be lost without the player seeing where.

<!-- test-run-evidence:start -->
## Test run evidence

> 2026-12-16 · `ux_playwright/specs/consequences/crops/11-barley.e2e.ts` · 13 expected · 0 unexpected · 0 flaky · 238 s · seed per test, Guided Farm, slot 1

| Test | Outcome | Evidence |
|---|---|---|
| the Guided Farm reads as plain language, with no JSON or tool names | verified | passed end to end; probe annotation: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS |
| an expensive or irreversible action shows a preview before it is confirmed | verified | passed end to end |
| a turn result is visible in the farm journal and can be inspected | verified | passed end to end |
| The protein meter shows the malting band and flags a disagreement between source and… | gap holds | gap: BG-1 - protein is a bare lot value with no malting band drawn: the 9-12.5% band and the DON threshold live only in engine code, there is no source-versus-plan band comparison, and pre-plant N is never recorded for the protein program. [assertion: Error: expect(locator).toBeVisible() failed] |
| Excess nitrogen visibly raises protein and lowers malting eligibility | gap holds | gap: BG-1 - the N planner shows soil N, MRTN and credits but never projects protein, and no malting-eligibility readout reacts to N; the planner footnote points at a barley field read that is never projected. [assertion: Error: expect(locator).toBeVisible() failed] |
| DON and germination gates apply at every outlet | gap holds | gap: BG-3 - germination is not in the storage projection and DON has no "not tested" state, so neither gate can be shown at any outlet; stored germination decay is not enforced for malting/feed lots. [assertion: Error: expect(locator).toBeVisible() failed] |
| A feed lot can never be paid at the malting price | gap holds | gap: Gate 8 (supported) enforces the malting/feed refusal matrix in the engine, but there is no malting-versus-feed outlet row, so the two prices are never compared in the desk. [assertion: Error: expect(locator).toBeVisible() failed] |
| The wet-bin and straw outcomes settle once each | gap holds | gap: the straw lot is unreachable in Guided Farm - the engine straw-fate action exists but the curated catalog has no straw entry, and no settlement is shown; BG-2 has the mulch-bonus advisory and settlement disagreeing on the gating crop. [assertion: Error: expect(locator).toBeVisible() failed] |
| Split N is bounded to the plan's rate, labelled lb/ac and defaulted to the remaining… | gap holds | gap: BG-1 - there is no split-N control bounded to the plan's remaining rate with that rate as the default; the generic rate field is unbounded by any plan. [assertion: Error: expect(locator).toBeVisible() failed] |
| The malting outlet is disabled with the failing gate in text, and feed remains… | gap holds | gap: the engine gate is supported, but the sale gate has no malting row at all, so it can neither be disabled with a reason nor leave feed selectable. [assertion: Error: expect(locator).toBeVisible() failed] |
| The protein projection is labelled an estimate and replaced by the measured reading… | gap holds | gap: there is no protein projection and no test action (the tool registry has none), so no estimate can be labelled or replaced by a measured reading. [assertion: Error: expect(locator).toBeVisible() failed] |
| The sale receipt shows protein, moisture, germination and DON on one screen | gap holds | gap: no sale receipt on the desk carries protein, moisture, germination and DON together; the action receipt is cents-only. [assertion: Error: expect(locator).toBeVisible() failed] |
| The sale gate is 360 px overflow-free and axe serious/critical clean | gap holds | gap: there is no barley sale gate dialog on the Crops desk to open. [assertion: Error: expect(locator).toBeVisible() failed] |

- **New truth** - Probe annotation on `the Guided Farm reads as plain language, with no JSON or tool names`: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS

<!-- test-run-evidence:end -->

## What the prompt asks for

- Baseline: barley field id, stage/GDD, nitrogen applied, preceding cereal, malting contract, harvest and drying work orders, bins and opening NAV.
- Trigger in the player's words: late planting, nitrogen overshoot, a skipped fungicide, shatter or lodging, wet harvest, a hot bin or a buyer rejection, with the public action that reaches it.
- Immediate damage: the first persisted stand, protein, disease-pressure, moisture, inventory, work-order or liability change.
- Delayed degradation with bounds and integer bushels: heat and pod loss, protein drift outside the malting band, germination drop, shrink, DON and sample risk, grade dock.
- Spread: Fusarium from a preceding cereal, wet lots damaging shared bins, rejected malting lots reaching feed buyers and cash.
- Persistence across tick, phase and crop-year: failed stand, rotation pressure, stubble and straw residue, hot-bin state, malting-grade loss and receivables.
- Observation before the premium is lost: heading date, projected protein, Fusarium risk, harvest moisture and bin heat.
- Recovery priced once: re-drying, aeration, reconditioning, re-grading to feed, replant or contract fallback, with residual damage kept.
- Refusal and valuation: protein, moisture, germination and DON at every outlet; a feed or DON lot is never paid the malting price.
- Settlement: inventory, shrink, drying, freight, cash, receivables, liabilities and NAV reconciled exactly once.

## Current UX support

Legend: yes = a dedicated surface exists today; partial = reachable through a generic form, record dump or single-value gauge; no = nothing in the dashboard reads it.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Field header: stage, GDD, heading date, stand, moisture | partial | partial | no | Stress chips `crop-plan.ts:71-174`; stage chip `crop-plan.ts:166-171`; heading date is not a chip; GDD only as a percent |
| Protein meter against the 9-12.5% malting band, source vs plan band | partial | partial | no | `proteinPct` is on the sale lot `protocol.ts:1078` and printed as a bare value `lot-quality.ts:123-125`; the band constant is engine-side `crop-quality.ts:1908`; no band is drawn anywhere |
| N plan card: applied/planned N, projected protein, overshoot risk | partial | partial | no | Nitrogen planner `crop-desk.tsx:1245-1374` shows soil N, MRTN and credits but no protein projection; the caveat says protein is on the barley field read `crop-desk.tsx:1362-1367`, yet no such field read is projected or rendered |
| Heading card: Fusarium risk, wet-window warning, spray action | partial | partial | no | Fusarium degree-day limiter is computed `observe-views.ts:3264-3280` but `yieldLimiters` has no renderer; spray is a generic curated action `action-catalog.ts:231-235`; no heading-specific warning |
| Germination card: count, storage decay, DON risk | no | no | no | Germination is not in the storage whitelist `observation.ts:447-485` or `StorageLotView` `protocol.ts:1441-1481`; decay is computed for the sale overlay `crop-quality.ts:2191-2213` and dropped `observation.ts:329-360` |
| Sale gate: malting vs feed per outlet, each gate, no relabel | partial | partial | no | Generic gate `sale-estimate.ts:188-299`; programme terms `specialty-contracts.ts:722-732`; buyer comparison `market-depth.tsx:255-449`; no malting row |
| Straw panel: bales, moisture, buyer quote, residue note | no | yes | no | Straw fate is a `harvest_logistics` action `harvest-logistics.ts:92-122`; the frontend catalog has no straw action (`action-catalog.ts`) |
| Receipt: protein, moisture, germination, DON, price on one screen | no | partial | no | Receipt shows only cents details `action-dialog.tsx:902-934`; the settlement board is generic `market-depth.tsx:468-618` |
| Estimates labelled, measured protein replaces the projection | partial | partial | no | Estimate tag `game-ui.tsx:136-196`; there is no protein projection and no test action in the tool registry |
| Persistence and rotation memory across the year boundary | partial | partial | no | Rotation timeline `crop-desk.tsx:1917-2031`; rotation hint `crop-plan.ts:491-532`; no cereal predecessor or malting-grade carry line |
| Settlement: inventory, shrink, drying, freight, cash, receivables, NAV | partial | partial | partial | Settlement board `market-depth.tsx:468-618`; NAV is a separate Finance view `finance-desk.tsx:984` |

## Gaps

- Protein has no band. The lot detail prints "Protein 12.4%" (`lot-quality.ts:123-125`) while the malting band (9-12.5%) and the DON reject threshold exist only in engine code (`crop-quality.ts:1908-1910`), so the player cannot see how close the lot is to losing the premium.
- The N planner never projects protein. Its own footnote points at "the barley field read" for protein (`crop-desk.tsx:1362-1367`), but no field observation publishes protein and no component renders it - the copy promises a surface that does not exist.
- Fusarium risk is computed and discarded: the degree-day limiter for `fusarium_head_blight` on barley (`observe-views.ts:3264-3280`) lands in `explain.yieldLimiters`, which the frontend never reads.
- Germination has no screen. The storage lot whitelist omits `germinationPct` (`observation.ts:447-485`), and the sale overlay's germination decay (`crop-quality.ts:2191-2213`, `observe-views.ts:1304-1350`) is cut at the wire (`observation.ts:329-360`), so a lot can silently fall below the 95% malting standard.
- No malting gate: the sale gate covers moisture, PHI, traceability and sample grade (`sale-estimate.ts:188-299`) but not protein, germination or DON, and no disabled malting row explains itself while feed stays available.
- The straw lot is unreachable in Guided Farm: the engine action exists (`harvest-logistics.ts:92-122`) but the curated catalog has no straw entry.
- The harvest gauge treats barley as generic grain: it shows the 15% severe gate but not the 13.5% drying gate, the 12-13% safe band, or the malting moisture limit together (`crop-desk.tsx:2080-2119`).
- There is no receipt that puts protein, moisture, germination, DON and price side by side; the action receipt is limited to cents fields (`action-dialog.tsx:902-934`).

## Proposed UX

- **Entry:** Crops desk -> Barley group -> field card -> a barley panel with Protein, N plan, Heading and Sale-readiness cards. The Crop guide keeps its catalog row for reference.
- **Protein meter:** one horizontal meter with the 9-12.5% malting band shaded, the current lot protein as a marker, the source specification and any plan-stated band as two labelled rows (never averaged), and a plain line: "inside band - malting eligible" or "above band - feed price applies".
- **N plan card:** applied and planned nitrogen in lb/ac, the marginal cost, and a protein projection that is explicitly labelled an estimate until a lot is tested. The split-N input is bounded to the plan's remaining rate with the full rate as the maximum.
- **Heading card:** heading date, Fusarium degree-day share, the wet-window warning, and the fungicide action with cost and label window. It reuses the risk limiter the engine already computes.
- **Germination card:** the count against 95%, decay per 30 days, DON risk, and the feed route with the premium loss stated. Missing values read "unavailable", never 0.
- **Sale gate:** outlet rows for malting (`coop_contract`), spot (`spot_elevator`) and feed (`feed_mill`); the malting row shows its failing gate in text while disabled ("protein above band", "germination below 95%", "DON risk"), the feed row stays enabled at its price.
- **Straw panel:** bales, moisture, buyer quote, and the residue note for next season with the straw-fate action.
- **Receipt:** protein, moisture, germination, DON and the applied malting or feed price on one sheet, with "Do another".
- **Primary flow:** plant -> split N with the protein projection -> head and spray -> harvest -> dry -> read the lot -> sell malting or accept feed.
- **Empty state:** "No barley yet. Plant from the Crops desk; the malting premium starts with the N plan."

## Data and server needs

- Add `germinationPct`, `heatDamageApplied` and the dryer ceiling to `STORAGE_LOT_KEYS` (`observation.ts:447-485`) and `StorageLotView` (`protocol.ts:1441-1481`).
- Add `cropQualityOutlook` (germination decay, projected germination) to `SALEABLE_LOT_KEYS` (`observation.ts:329-360`) and `SaleableLotView` (`protocol.ts:1060-1092`).
- Publish the malting protein band and DON threshold with the lot, or a derived `maltingEligibility` gate, so the UI never re-derives a catalog number.
- Project a field protein estimate and heading/Fusarium block from `harvestExplainView` (`observe-views.ts:3264-3280`), and render `yieldLimiters` somewhere - today it is dropped entirely.
- Add a straw-lot projection and curated action for the straw fate (`harvest-logistics.ts:92-122`).
- Fix the N planner footnote (`crop-desk.tsx:1362-1367`) to point at a real surface, or remove it until one exists.
- If a protein test action is wanted, the tool registry has none; that is an engine addition, not a UI label.

## Accessibility

- Keyboard path: Crops desk -> barley field -> N plan -> heading spray -> harvest -> sale gate.
- Protein, DON, germination and malting status are icon plus text, never colour alone.
- Numbers in %, bu/ac, bu and ¢/bu, tabular; the protein meter's accessible name reads "Protein 12.4 percent, malting band 9 to 12.5" in words.
- The split-N input is arrow-adjustable, unit-labelled (lb/ac) and a 44 px target; the band is drawn as a marker, not a colour fill alone.
- At 360 px the field page, protein meter and sale gate have no horizontal overflow.
- Reduced motion freezes the heading and gauge animation; sound is opt-in; axe is serious/critical clean in the sale dialog.

## Player mental model and learnability

- **Prerequisites:** malting barley needs protein inside a band, live germination and low DON; nitrogen raises protein.
- **Likely misconception:** "more nitrogen means more money." The N card must show protein rising and the malting premium falling at the top of the band.
- **First success:** a protein reading inside the band at the malting buyer.
- **Teaching order:** plant window -> N and protein -> heading disease -> harvest moisture -> germination in storage -> malting versus feed.
- **Safe practice:** Practice mode with two N rates side by side and a feed outlet that always accepts the downgrade.

## Usability risks

- **The protein band is ambiguous** - prevention: source and plan bands sit side by side with a note when they differ; recovery: the buyer's actual decision shows its threshold.
- **An N overshoot is invisible until sale** - prevention: the protein projection updates as N is planned; recovery: the feed price and the loss are itemised.
- **DON is mistrusted** - prevention: the ticket names the test and the threshold; recovery: the history shows the wet heading window.
- **Germination loss is discovered late** - prevention: the storage card shows the count decaying; recovery: the feed route and the premium loss are explicit.
- **A malting outlet is disabled with no visible reason** - prevention: the row reads "malting - protein above band" or "germination below 95%"; recovery: feed stays enabled at its price.
- **The protein projection is read as a lab result** - prevention: the N card labels it an estimate until the lot is tested; recovery: the settled lot protein replaces it.

## Emotional experience and pacing

- **Before:** ambition - this is the premium small grain.
- **During:** tension at heading and nitrogen, then a careful harvest and storage watch.
- **After:** pride at a malting ticket, or the honest sting of a feed downgrade.
- **Peak and ending:** the peak is the protein reading landing inside the band; the ending is the buyer's grade decision. Remove arrogance, keep the craft.

## Juice and feedback moments

- **Protein settles** (level 2): the meter eases to the reading with the band shaded; reduced motion: final reading; sound: none.
- **Malting accepted** (level 3): the buyer's stamp lands and the premium line appears; reduced motion: final stamp; sound: one warm chime, opt-in.
- **Feed downgrade** (level 2): the ticket reprints at the feed price with a thud, not fanfare; reduced motion: final ticket; sound: one dull tone, opt-in.

## Open questions

- Which protein band should the game treat as canonical when the source and the plan disagree?
- Is the malting premium best taught by the N plan or by the first downgrade?
- Should straw be a separate contract or folded into the malting ticket?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The protein meter shows the malting band and flags a disagreement between source and plan bands.
- [ ] Excess nitrogen visibly raises protein and lowers malting eligibility.
- [ ] DON and germination gates apply at every outlet, and an untested DON reads "not tested".
- [ ] A feed lot can never be paid at the malting price.
- [ ] The wet-bin and straw outcomes settle once each.
- [ ] Split N is bounded to the plan's rate, labelled lb/ac and defaulted to the remaining plan.
- [ ] The malting outlet is disabled with the failing gate in text, and feed remains selectable.
- [ ] The protein projection is labelled an estimate and replaced by the measured reading after the test.
- [ ] The sale receipt shows protein, moisture, germination and DON on one screen.
- [ ] The sale gate is 360 px overflow-free and axe serious/critical clean.

## Core dependencies (out of scope)

- Protein-from-nitrogen, germination decay and DON models are engine calibration.
- Malting grade gates, test-weight bands and discounts are catalog and engine truth.
- A protein test action does not exist in the tool registry; adding one is engine work.
- Settlement and straw byproduct accounting are engine settlement; the UI reconciles the tickets.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.
