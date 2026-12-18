# Honest-advice reader - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/information/01-honest-advice-reader-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`. Static analysis only; no Playwright run.

## Verdict

Partially supported. The Info desk has a real Advice inbox with source, topic, confidence and age chips, a Source catalog with accuracy/bias/cost/lag, and an evidence drawer that separates Published from Withheld. But the honesty loop is not closed: the tip's value and band never reach the desk, the Market desk does publish a value for the delivered signal, the seed that generated the noise is shown by default, and raw advisor ids are the names everywhere. The settlement block attributes a forecast outcome to a tip by topic alone, there is no deal preview before a paid read, no way to compare advisors on one question, no pin or check flow, and no qualitative state when an error is missing. It reads as an advice ledger today, not yet as an advisor experience a student can weigh and learn from.

## What the prompt asks for

- An Advice inbox where every tip row names its source, a confidence band, its age in days and a one-line claim, with an expiring state and an inbox badge.
- A Source catalog that compares advisors on one question: accuracy band, bias tendency, last-heard date, grouped by topic.
- A detail drawer with a Published block (accuracy, bias, absolute error with units) and a Withheld block with a reason, so the concealed truth can never be reconstructed.
- Tip actions: read, compare sources, pin to the plan queue, ask again with a fee/wait preview, mark to check with a settlement-day picker bounded to the field's window.
- A settlement check card comparing the advice with the realized value on the same field, with absolute error and a quiet verdict.
- Honest warnings (old tip, strongly biased source, unavailable advisor) plus empty and unavailable states.
- Progression from one advisor to disagreement, to a per-advisor calibration strip, to quiet-source filters and plan pins.
- Accessibility: text chips for confidence and age, icon plus word for bias, units and tabular figures, focus return, reduced motion, 44 px targets, no overflow at 360 px.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Tip row with source, confidence, age and claim | partial | partial | partial | `info-desk.tsx:1829-1889` shows a mono `sourceId`, a topic badge, a confidence label and an age chip; there is no claim field anywhere in `AdviceSummary` (`info-desk.tsx:127-144`) |
| Value and error band with units | no | partial | partial | The projection omits both (`observe.ts:4184-4203`), so the row always says "No value published" (`info-desk.tsx:1871-1878`) and the drawer "not published" (`info-desk.tsx:2233-2242`); only the Market desk shows a unitless `value ± errorBand` (`market-depth.tsx:1038-1044`), and `AdviceSignalView` has no unit (`protocol.ts:1306-1318`) |
| Published / Withheld detail | yes | no | partial | Drawer at `info-desk.tsx:2255-2317`; the cockpit's advisory ledger publishes only the state witness (`integrity-desk.tsx:946-1002`) |
| Source catalog with accuracy, bias, fee, lag | partial | no | no | Table at `info-desk.tsx:1690-1787`; rows parsed at `sensor-plan.ts:244-285`; no topic grouping, no last-heard, no owner hours |
| Compare sources on one question | no | no | no | No question picker or topic column; `AdviceSource` has no topics or display name (`info-network.ts:21-41`) |
| Ask again with fee/accuracy/bias preview | no | no | no | No advice case in `action-summary.ts:445-485`; `observe` is not dry-runnable (`registry.ts:235-247`); the form shows no fee (`action-fields.ts:776-783`) |
| Pin to plan / mark to check | no | no | no | `plan-tray.tsx:15-35` queues tool calls only; `journal-panel.tsx` has no advice reference |
| Settlement check on the same field | partial | no | no | Topic-only join at `observe.ts:4181-4183`; drawer block at `info-desk.tsx:2318-2370` |
| Expiring / expired tip state | no | no | no | `activeAdviceReads` drops expired reads before projection (`observe.ts:4167`, `info-state.ts:247-261`); the red age chip (`info-desk.tsx:1846-1858`) can never fire; `adviceAlerts` lands only in the global alert list (`observe-alerts.ts:3056-3078`) |
| Honest qualitative state when no error | no | no | no | The band is silently omitted (`info-desk.tsx:1875-1877`); no "qualitative" state exists in `src` |
| Unavailable advisor state | no | no | no | `AdviceSource` has no phase, availability or reason (`info-network.ts:21-41`); `get_advice` is `phase: '*'` (`info-advice.ts:242`) |
| Calibration strip / quiet filter / inbox badge | no | no | no | Tabs are plain labels (`info-desk.tsx:1224-1229`); nothing accumulates per-source hit history |
| Accessibility: text chips, bias icon+word, units, focus, 44 px | partial | partial | no | Chips and bias word exist (`info-desk.tsx:1758-1766,1841-1858`); no units; buttons are h-7/h-8 (`button.tsx:21-31`); focus comes from Base UI (`sheet.tsx:47-79`) and is untested (`src/_astro/tests/info-desk.test.ts:65-74`) |
| No concealed-truth exposure | no | partial | no | Seed shown by default (`PlayScreen.tsx:491-495`, `ui-state.ts:55-59`, `manager.ts:1345-1347,1383`); noise derived from it (`info-advice.ts:580-597`) |

Legend: yes = a designed surface exists; partial = raw or partial data is shown, or the path is incomplete; no = nothing in the frontend.

## Gaps

Resolved since the last run: none. I re-checked every finding from the previous report at its cited line and each still reproduces in the current tree; the two items that report already marked resolved also remain in place - the honesty test still asserts only that `value ± errorBand` cannot recover truth (`tests/unit/tools/info-observation-honesty.test.ts:19-27`) and the drawer still carries its Withheld note (`info-desk.tsx:2314-2317`). No earlier finding could be confirmed fixed, so the findings below are the full current list.

- **[Critical] The withheld value is solvable from the seed the header shows by default.** `seedVisibilityStore` defaults to `true` (`ui-state.ts:55-59`) and the play header prints `seed ${session.seed}` (`PlayScreen.tsx:491-495`); the server sends the seed unless the launch ticked "Blind seed" (`manager.ts:1383`, default seed `'1'` at `manager.ts:1345-1347`). The advice draw is `uniform(seed, 'advice', clock.day, rngPhaseCoordinate(yearIndex, phase, 'advice', source.id), 0) * 2 - 1`, scaled by the fidelity and `1 + lagDays * 0.15` (`info-advice.ts:580-597`), and the reported value is `truth * (1 + bias) + noise * (1 - accuracy) * |truth|` (`info-network.ts:442-445`). Every other input is published: accuracy and bias in the catalog (`observe.ts:4157-4166`), the subscription `noiseMultiplier` (`observe.ts:4126-4141`), the fidelity on the read result (`info-advice.ts:773`), lag in the catalog. A student who knows seed, day, phase and source reproduces the noise and solves `truth = value / (1 + bias + noise * (1 - accuracy))`. The value is already on screen on the Market desk for the delivered signal (`market-depth.tsx:1038-1044`, built from `market-advice.ts:381-392`). The read id shown in the drawer's Ids section (`info-desk.tsx:2373-2385`) is a SHA-256 of a domain-separated seed token (`info-state.ts:220-235`), so a guessed seed can be confirmed even with the badge hidden. The honesty test never touches the seed algebra (`info-observation-honesty.test.ts:19-27`). This one finding invalidates the feature's central promise.

- **[High] The tip's value and band never reach the Info desk.** The projection builds each read by hand and omits `value` and `errorBand` (`observe.ts:4184-4203`) even though `AdviceRead` persists both (`info-state.ts:180-183`) and `projectedFields` lists every field it does project (`observe.ts:4125-4136`). The inbox row therefore always renders "No value published" (`info-desk.tsx:1871-1878`) and the drawer's Value row always renders "not published" (`info-desk.tsx:2233-2242`). The only numeric readout is the Market desk's unitless signal (`market-depth.tsx:1038-1044`). A student comparing two tips cannot see which is more precise or whether the band is narrow. Publish this only after the Critical finding is fixed, or the value makes the truth solvable.

- **[High] Raw ids are the names on every advice surface.** Inbox source is `font-mono {row.sourceId}` (`info-desk.tsx:1835-1837`); the drawer subtitle is `{sourceId} · {id}` (`info-desk.tsx:2216-2220`) and the Source row repeats it (`info-desk.tsx:2243-2246`); "Reads in flight" prints the read id (`info-desk.tsx:1985`); the Ids section lists advice, forecast and subject ids (`info-desk.tsx:2373-2385`); the Market desk prints the source id (`market-depth.tsx:1030-1032`); the catalog names sources `titleCase(source.id) (kind)` (`info-desk.tsx:1738-1741`). The prompt's criterion is explicit: no advisor id, tip id or raw tool name in the inbox, drawer or journal. A student learns `crop_consultant` as the advisor's identity instead of "Crop Consultant, agronomist".

- **[High] A paid read has no deal preview and no designed receipt.** `get_advice` is in the `observe` domain, absent from the dry-run sets (`registry.ts:235-247`, `input-schema-fallbacks.ts:328-340`), so the Review stage says "This tool does not accept a dry run" (`action-dialog.tsx:516-521`). `actionSummaryLines` has no advice case (`action-summary.ts:445-485`), so the form shows no fee, waiver, owner hours, lag, accuracy or bias before spending - just topic, free-text source and signalRef (`action-fields.ts:776-783`). After the call, the generic receipt only surfaces `costCents` (it matches the settlement key filter, `settlement-preview.ts:63-70,120-127`); owner hours, accuracy, bias, delivery day and the read id appear as raw detail rows in the outcome banner (`outcome-banner.tsx:596-609`). The deal ("$150.00, 1 owner hour, reply day 14") is never visible in one place.

- **[High] The settlement check can credit another subject's outcome to the tip.** The join is `resolvedOutcomes.find((entry) => entry.topic === read.topic)` (`observe.ts:4181-4183`). The read has no subject or field (`info-state.ts:175-190`); resolved outcomes carry a `subjectId` (`observe-alerts.ts:3372-3387`) and can belong to a different crop or counterparty (`adviceTopicTruth` returns crop, standing and price subjects, `market-advice.ts:232-311`). The drawer's "Band" row is the forecast's p10/p90 containment, not the advice's error band, yet it sits under "Settlement check" and says "inside the published band" (`info-desk.tsx:2318-2370`, `observe-alerts.ts:3412-3418`); the subject is a raw id (`info-desk.tsx:2328-2331`). The engine test asserts this join as intended for a read with no subject (`tests/unit/engine/enh-advice-journal-outcomes.test.ts:80-88`). A student can be told their frost tip was right because a corn price forecast resolved well.

- **[High] The advisor is typed as a source id, and the declared date filter does nothing.** `source` is a free-text input with the hint "Advisor source id; leave blank for free farm guidance" (`action-fields.ts:776-783`), although the catalog already lists every source with accuracy, bias, fee and lag (`info-desk.tsx:1690-1787`). The schema declares `fromDay`/`toDay` (`info-advice.ts:267-269`) but the handler reads only source, topic, crop, signalRef and read id (`info-advice.ts:274-280`), and the form offers no date fields. The only advice picker is the delivered `signalRef` option (`entity-options.ts:212-219`).

- **[High] Nothing compares two advisors on one question.** The catalog is a flat Source/Accuracy/Bias/Cost/Lag table (`info-desk.tsx:1696-1782`); there is no question picker, no topic grouping and no last-heard column - the note admits "Last-heard day is not published" (`info-desk.tsx:1784-1787`). `AdviceSource` has no display name and no topics (`info-network.ts:21-41`), so the catalog cannot even say which advisor covers frost. Core loop step 3 ("compare sources on the same question") cannot be performed anywhere. Owner hours are parsed (`sensor-plan.ts:271`) but never displayed.

- **[Medium] Expiring tips are invisible in the inbox and expired tips disappear.** The inbox lists only `activeAdviceReads` (`observe.ts:4167`, `info-state.ts:247-261`), so the red age-chip branch (`info-desk.tsx:1846-1858`) can never fire - it needs `currentDay > expiresDay`, but that read is already filtered - and there is no amber "expires soon" state. `adviceAlerts` already computes `daysToExpiry` and a message (`info-state.ts:263-305`) but feeds only the global alert list (`observe-alerts.ts:3056-3078`); the Info tabs carry no badge or count (`info-desk.tsx:1224-1229`). The prompt's recovery ("keep the tip and its history") fails: the read vanishes from the desk. The consult reply card in the same inbox already reads alerts (`info-desk.tsx:175-235,1800-1818`), so the advice alert could ride the same path.

- **[Medium] A missing numeric error silently disappears.** The inbox omits the band entirely when `errorBand` is undefined (`info-desk.tsx:1875-1877`) and the drawer prints "not published" (`info-desk.tsx:2343-2348`); nothing in `src` renders a qualitative state. A missing error reads as zero error, and the settlement card only calls a tip unscoreable through a null `intervalHit` (`info-desk.tsx:1945-1949`).

- **[Medium] Pin to plan and mark to check do not exist.** The plan tray queues tool calls only (`plan-tray.tsx:15-35`); the drawer (`info-desk.tsx:2206-2386`) has no pin or ask-again control beyond Copy/Close. Nothing creates a settlement check card in the journal (`journal-panel.tsx` has no advice reference); the only check is the engine-resolved block in the drawer (`info-desk.tsx:1936-1970,2318-2370`).

- **[Medium] Advice controls are below the 44 px target.** Shared sizes are h-8 (32 px) default and h-7 (28 px) sm (`button.tsx:21-31`); the Evidence button is sm (`info-desk.tsx:1863-1869`), the drawer's Copy buttons are sm (`evidence-drawer.tsx:139-148,184-193`) and the drawer close is icon-sm (`sheet.tsx:60-75`).

- **[Medium] The equipment-advice handoff is contradictory.** `buy_machine` consumes `recommendationId`, which is really an advice read id (`machinery.ts:999-1044`), but `get_advice`'s schema neither declares `recommendationId` nor reads it (`info-advice.ts:247-280`), while the fallback table still lists it as a `get_advice` handler key (`input-schema-fallbacks.ts:1365-1375`). The tool description says `buy_machine` consumes it "through adviceReadId" (`info-advice.ts:273`). A student told to buy the recommended machine has no picker to carry the read id into the purchase form.

- **[Medium] The confidence chip and bias display can be misread.** The chip says "medium confidence" (`info-desk.tsx:1841-1845`) without "in the estimate" - it can read as a chance of profit. Bias appears as `↑ optimistic +0.12` in the catalog (`info-desk.tsx:1758-1766`) and `+0.12 (over-optimistic)` in the drawer (`info-desk.tsx:1920-1929`): the same fact in two vocabularies, and neither is a warning even for a strong bias. The prompt's "This tip is older than the crop stage it describes" warning has no equivalent - the read carries no crop stage.

- **[Low] No calibration strip and no quiet-source filter.** Nothing accumulates per-source checked tips or mean absolute error; the tabs are plain labels (`info-desk.tsx:1224-1229`). The forecast-skill audit (`info-desk.tsx:2050-2118`) tracks the player's own forecasts by topic, not advisor calibration.

- **[Low] An advisor can never appear unavailable, so the recovery state is missing.** `AdviceSource` has no phase, availability or reason (`info-network.ts:21-41`); `get_advice` is `phase: '*'` (`info-advice.ts:242`). There is no greyed-out row, no "returns in phase X" line and no reminder chip.

- **[Low] Advice vocabulary is not in the glossary and "absolute error" is unexplained.** The information glossary defines rumour, reliability band, knowledge flag and town event (`glossary.ts:924-954`); there is no entry for confidence, bias, error band or absolute error, and the drawer's Absolute error row has no tooltip (`info-desk.tsx:2341-2348`). The prompt asks for "how far the tip was from the truth, in either direction" once, in place.

- **[Low] The AI cockpit's advice log is a state witness, not an advice call log.** The Advisory ledger shows tool name, code, a state-witness badge, day and phase (`integrity-desk.tsx:946-1002`), sourced from journal witness rows (`integrity-plan.ts:582-626`). It shows no source, topic, value, band, confidence or withheld-field marker, and opens with "settled delta not published" (`integrity-desk.tsx:961`).

- **[Low] In-flight reads have no topic, and the empty state does not teach.** `PendingAdviceRequest` carries `topic` (`market-advice.ts:102-121`) but the projection publishes only id, source, dueAt, cost and hours (`observe.ts:4205-4217`), so "Reads in flight" shows a mono id and a source id (`info-desk.tsx:1976-2001`). The empty copy is "No active advice reads. Ask a source for advice to fill the inbox." (`info-desk.tsx:1822-1826`) - it does not mention the morning phase or the catalog, unlike the prompt's teaching empty state.

## Proposed UX

- **Advice slip** at the top of the Info desk Inbox tab: a source crest (kind glyph plus catalog name), the topic, a one-line claim composed from published parts ("Crop Consultant sees corn at 4.35 ± 0.40 $/bu"), a confidence chip reading "medium confidence in the estimate", an age chip "3 days old" (amber inside `ADVICE_FRESHNESS_WARNING_DAYS`, red past expiry), an expiry line "expires day 14 · 2 days left" and an "estimate" tag. The Inbox tab gets a "new" dot and an expiring count.
- **Honest number line** with tabular figures and the topic's published unit: "4.2 ± 0.4 t/ha · estimate". When no error is published, a distinct qualitative chip: "No error published - treat this tip as qualitative", never 0 or a dash.
- **Tip drawer** (reuse the EvidenceDrawer): *The tip* (claim, topic, source name, value, band, made day, expires day, lag, subject in words), *Published* (accuracy band plus word, bias arrow plus "leans optimistic/cautious", fee, owner hours, a one-time "absolute error = how far the tip was from the truth, in either direction"), *Withheld* ("The farm office keeps the true value behind this tip. You see its band, never the truth."), and a *Settlement check* that names the field in words and refuses a cross-subject match.
- **Compare sources** block: a question picker defaulting to the tip's topic, then one row per advisor with name, accuracy band, bias arrow and word, fee, owner hours, lag, "covered by your subscription", "last heard: not published" as an honest state, and a "quiet source" filter for low-accuracy advisors.
- **Ask again** dialog: an advisor select grouped by topic (each option: name, last-heard or "not published", confidence band), a question picker, and one deal block above the button - "Fee $150.00 (waived by the Grain Wire subscription) · 1 owner hour · reply expected day 14 · accuracy 86%, leans optimistic · replaces a 3-day-old tip". After the call the drawer keeps a receipt: "Asked Crop Consultant about frost on day 11 · $150.00 · reply day 14" with a "Read another tip" action.
- **Pin to plan:** an informational chip in the plan tray carrying source, topic and age - never auto-running a chore; a separate "Queue the action it feeds" button opens the normal action dialog. **Mark to check:** a settlement-day picker bounded to the chosen field's settlement window, defaulting to the next settlement, creating a check card in the journal.
- **Settlement check card:** advice value, realized value, absolute error with unit and a quiet verdict ("called it", "close", "missed it"), field and subject named in words. A different-subject outcome is refused with a link to the matching read: "This outcome belongs to corn; your tip was about North 40 frost - open the matching read."
- **Seed hygiene:** default "Show seeds in local views" to off in play views, or derive the advice noise from a run-private salt the player never sees; drop the seed-token read id from the drawer's Ids section. No value may be published until this is done.
- **Empty and unavailable states:** "No advice yet. Advisors publish tips during the morning phase - open the source catalog to see who is available." and "This advisor is away until the evening phase - remind me then" with a reminder chip on the advisor row.

## Data and server needs

- The dashboard needs `value`, `errorBand` and a per-topic `unit` on each projected read; today `AdviceRead` persists value and band (`info-state.ts:180-183`) but the projection drops them (`observe.ts:4184-4203`) and no unit exists (`protocol.ts:1306-1318`). This is engine-owned data and is blocked on the noise fix.
- A per-run private salt for the advice noise (or a seed that is not shown in play views) so the published value is not invertible: `info-advice.ts:580-597` draws from the visible seed; `manager.ts:1345-1347,1383` and `ui-state.ts:55-59` expose it.
- A subject/field identity on `AdviceRead` (`info-state.ts:175-190`) so the settlement join is not `topic` alone (`observe.ts:4181-4183`), and so "mark to check" can bound its day picker to the field's settlement window.
- Project `adviceAlerts` (message, days to expiry, enabling tool) into `desks.information` so the inbox can show expiring tips without opening the global Alerts tab (`info-state.ts:263-305`, sent today only at `observe-alerts.ts:3056-3078`).
- A source display name, supported topics and a last-heard day (or an explicit "not published"), plus owner hours in the catalog row; the catalog already parses accuracy, bias, fee, lag and owner hours (`sensor-plan.ts:244-285`, `observe.ts:4157-4166`).
- Carry `topic` on `pendingAdvice` so "Reads in flight" can say what was asked (`market-advice.ts:102-121`, `observe.ts:4205-4217`).
- Implement `fromDay`/`toDay` or remove them from the `get_advice` schema (`info-advice.ts:267-269`), and reconcile `recommendationId` between `get_advice` and `buy_machine` (`info-advice.ts:247-280`, `machinery.ts:999-1044`, `input-schema-fallbacks.ts:1365-1375`).
- A per-source calibration history (checked tips, hits, mean absolute error) is needed for the calibration strip; it does not exist yet.
- On the server side, `_elysia` needs no new route if the desk projection grows; the desk view is already loosely typed (`protocol.ts:2788`). If the cockpit log is to show advice fields, its journal witness rows need them (`integrity-plan.ts:582-626`).

## Accessibility

- Rows read as "source, claim, confidence, age" to screen readers: "Crop Consultant, frost, medium confidence in the estimate, 3 days old, expires day 14". Today the source is a mono id and there is no claim (`info-desk.tsx:1834-1889`).
- Confidence and age stay text chips, never colour alone; bias stays an icon plus the word "optimistic" or "cautious" (`info-desk.tsx:1758-1766,1841-1858`).
- Every number keeps its unit and tabular figures - "±0.4 t/ha", "3 days old", "day 14" - never a bare "0.4". The inbox value line is not tabular today (`info-desk.tsx:1871-1878`); drawer rows are (`evidence-drawer.tsx:94`).
- Evidence, Copy, pin and ask-again controls must be 44 px targets; shared `sm` buttons are 28 px (`button.tsx:21-31`, `evidence-drawer.tsx:139-148,184-193`).
- The drawer comes from Base UI Dialog, which traps focus and returns it to the trigger (`sheet.tsx:47-79`); no test covers focus because `src/_astro/tests/info-desk.test.ts:65-74` renders static markup.
- At 360 px the inbox, catalog and drawer stack in one column with no horizontal overflow; the 5-column catalog table has no overflow wrapper (`info-desk.tsx:1696-1782`) and the 5-tab strip is long (`info-desk.tsx:1224-1229`) - unverified static.
- Reduced motion turns the settlement draw into its final frame; the global motion preference exists and sound is opt-in.
- "Absolute error" is explained once in a tooltip; the Withheld block stays plain text, not a locked icon alone.

## Player mental model and learnability

- **Prerequisites:** the student knows advice can be wrong, that a source has a track record, and that an estimate is not a promise.
- **Likely misconception:** "If I know the error and the outcome, I can work out the true value." The drawer must explain that the published error is a coarse band, not an equation, and that the true value stays private - and that must be true before it is said, which the seed currently breaks.
- **First success:** opening one tip, finding its source in the catalog and pinning it to the plan queue.
- **Teaching order:** what a tip is -> who said it -> how old it is -> how wrong it has been -> what to do with it -> how it turned out.
- **Safe practice:** Practice mode with a replayable tip set; checking a tip against settlement costs nothing.

## Usability risks

- **An old tip is treated as fresh** - prevention: age on every slip, an amber warning window and a red expiry chip; recovery: one click asks the source for a fresh read.
- **A confidence chip is read as a chance of profit** - prevention: the chip says "confidence in the estimate", not "chance of success"; recovery: the settlement card shows what confidence actually tracked.
- **A precise-looking ± band is treated as a guarantee** - prevention: the band carries its unit, an estimate label and the source's accuracy; recovery: the check card compares it with realized outcomes.
- **A source ranking looks like truth** - prevention: no hidden-truth column and a named Withheld block; recovery: switching sources shows the disagreement.
- **A settlement outcome is read as the tip's own error** - prevention: name the field and subject in words and label whose forecast the error belongs to; recovery: refuse a cross-subject match and link to the matching read.
- **A missing error is read as zero error** - prevention: a distinct "no error published" qualitative state, never a 0 or a dash; recovery: the settlement card marks the tip unscoreable and explains why.
- **The seed makes the withheld value solvable** - prevention: hide the seed in play views or salt the noise; recovery: none in the UI - it is an engine fix.

## Emotional experience and pacing

- **Before:** curiosity, the pleasant clutter of opinions around the kitchen table.
- **During:** judgment - comparing, discarding, committing to one tip.
- **After:** a small, honest reckoning at settlement: right, wrong or close.
- **Peak and ending:** the peak is a settlement check that lands close after a hard call; the ending is a calibration strip that feels earned. Remove the feeling of being second-guessed by an invisible system - and never let the player feel the game quietly solved the field for them, which a reconstructible band would do.

## Juice and feedback moments

- **Tip arrives** (level 1): a paper slip slides into the inbox with the source crest; reduced motion: it appears; sound: none.
- **Settlement check lands** (level 2): the error bar draws from advice to realized and settles on the exact number; reduced motion: final bar; sound: one soft stamp, opt-in.
- **Advisor calibration milestone** (level 3): a small ribbon on the source row after five checked tips; reduced motion: static ribbon; sound: a short chime, opt-in.

## Open questions

- Should students see numeric bias, or only a word like "optimistic"?
- How many advisors can disagree before the inbox becomes noise rather than a lesson?
- Does a "withheld" marker build trust, or make students hunt for the hidden value?
- If the run seed must stay visible for benchmark debuggability, can play views and cockpit views differ - hidden in play, shown in the cockpit?
- Which unit does each advice topic use, and who owns that mapping - the engine or the UI?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name. (Unmet: the advisor is typed as an id, `action-fields.ts:776-783`, and raw ids appear throughout, `info-desk.tsx:1835,1985,2216-2220,2373-2385`.)
- [ ] Every expensive or irreversible action has a preview and a confirmation. (Unmet: no advice summary and no dry run, `action-summary.ts:445-485`, `registry.ts:235-247`; the dialog still confirms.)
- [x] The result is visible in the journal/inbox and can be inspected. (Met: inbox and drawer, `info-desk.tsx:1820-2001,2206-2386` - though the value itself is not visible.)
- [x] Every advice row shows its source, confidence and age. (Met in presence, not in quality: `info-desk.tsx:1834-1859` shows a raw source id, a confidence label and an age chip; the confidence wording is ambiguous.)
- [ ] No screen, tooltip or journal line exposes the concealed truth, directly or by reconstruction. (Unmet: seed-derived noise, see the Critical finding; `market-depth.tsx:1038-1044`, `info-advice.ts:580-597`.)
- [ ] A tip without a published error shows an honest qualitative state, not a made-up number. (Unmet: the band is silently omitted, `info-desk.tsx:1875-1877`.)
- [ ] Settlement checks compare advice with realized outcomes on the same field. (Unmet: topic-only join, `observe.ts:4181-4183`; the Band row is forecast interval containment, `info-desk.tsx:2350-2357`.)
- [ ] No advisor id, tip id or raw tool name appears in the inbox, drawer or journal. (Unmet: `info-desk.tsx:1835,1985,2216-2220,2373-2385`.)
- [ ] The settlement-day input is bounded to the field's settlement window and defaults to the next settlement; confidence and error are display-only with units. (Unmet: no input, no unit, no subject on the read - `info-state.ts:175-190`, `protocol.ts:1306-1318`.)
- [ ] The "Ask again" preview shows fee or wait, accuracy band and bias before the player spends, and the drawer keeps a receipt afterwards. (Unmet: no Ask again control, `info-desk.tsx:2206-2386`; no advice summary, `action-summary.ts:445-485`.)
- [ ] A test asserts that published error plus a later outcome cannot reconstruct the concealed truth. (Unmet: `tests/unit/tools/info-observation-honesty.test.ts:19-27` covers `value ± errorBand` only, not the seed or a later outcome.)
- [ ] At 360 px the inbox, catalog and drawer have no horizontal overflow, and axe is clean with the drawer open. (Unmet/unverified static: 44 px targets fail at `button.tsx:21-31`; the catalog table has no overflow wrapper at `info-desk.tsx:1696-1782`.)

## Core dependencies (out of scope)

- Advice accuracy, bias, error band and absolute error are produced by the engine's advice simulation (`info-network.ts`, `info-advice.ts`); the UI displays them and never recomputes or fills them in.
- The hidden truth stays engine-owned: the UI can show a withheld marker but cannot show the value.
- Settlement values come from the engine's settlement and persisted forecast outcomes (`observe-alerts.ts:3372-3424`); the check card compares them and does not estimate them.
- Whether the noise draw is non-invertible is an engine decision (`info-advice.ts:580-597`, `info-network.ts:429-468`); the dashboard can hide the seed but cannot make the draw private on its own.
- A tip's unit, field/subject identity and source display name must be published by the engine projection before the UI can label them honestly (`info-state.ts:174-190`, `info-network.ts:21-41`).
- Advisor availability by phase, per-source calibration history and source topics are engine data that do not exist yet (`info-network.ts:21-41`).
