# Paid-information-portfolio farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/110-paid-information-portfolio-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported, and the information *honesty* is arguably the best in the batch. The Information desk publishes an installed-sensor table with status/last-read/life-left, a coverage matrix, a subscription shelf with cost/term/noise multiplier/coverage, expiry warnings with days left, a source catalog with accuracy/bias/cost/lag, an advice inbox whose each row is marked "estimate" with an Evidence drawer that states "the field truth behind this tip is not published" (`src/_astro/src/components/game/info-desk.tsx:1424-1550,1551-1788,1793-2005,2206-2386`), a forecast-skill audit and strip-trial intervals (`info-desk.tsx:2050-2173`). The wire types `desks.transplants` but leaves `desks.information` as `unknown` (`src/_elysia/app/src/protocol.ts:2788`, bounded at `observation.ts:3782`). Missing: no band-before/after comparison card, no decision ledger linking a purchase to the decision it informed, no explicit value-of-information "unavailable" line, and no purchase preview with expected narrowing and cash-after readout.

## What the prompt asks for

- Buy sensors and feeds with real cash, attach to a field or source, never taking a price from the player.
- Tighten only what an asset covers; never disclose the hidden truth.
- Submit a forecast and have it scored against what happened, with the horizon published.
- Run a strip trial returning a confidence interval usable in a real input decision.
- Mark expired feeds and stale advice with a renewal path.
- Settle information cost once, reconcile with NAV, and show value-of-information only if the engine can price it.
- An Information desk with portfolio table, band-comparison card, freshness strip, forecast scorecard, trial card, decision ledger and empty state.
- Purchase preview: cost, coverage, expected narrowing (estimate), expiry and decision it could inform, with cash after beside price; in-dialog receipt with asset row, band before/after and renewal date.
- Bands drawn as ranges but always carrying numbers and a sentence; no colour-only freshness; glossary for confidence interval, fidelity and value of information.
- 360 px stacked portfolio rows, 44 px renew/cancel, axe-clean, names matching visible content.

## Current UX support

Legend: yes = reachable and complete; partial = reachable but missing state, preview or recovery; no = absent from that mode; n/a = the mode has no such surface.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Information desk reached from Office | yes | n/a | no | `office-dialog.tsx:170-173,290`; `info-desk.tsx:1111-2389`; no farmstead tile |
| Portfolio table with asset, coverage, cost, freshness, expiry | partial | partial | no | `info-desk.tsx:1424-1499` sensors; `:1620-1688` subscriptions; `:1793-2005` advice; no single portfolio table |
| Band before/after comparison card | no | partial | no | `info-desk.tsx:1355-1409` read-bands table shows value + band + status, not a with/without pair |
| Hidden truth never shown | yes | partial | no | `info-desk.tsx:1931-1935` "Withheld: the field truth… is not published"; `:2315-2317` same in drawer; bands only at `:522-533` |
| Freshness with word + age and renew action | partial | n/a | no | `info-desk.tsx:1628-1649` expiry warning with days left and "Renew from the subscription shelf"; `:1841-1859` age badge |
| Sensor buy/place with cash cost and field binding | partial | partial | no | `info-desk.tsx:1431-1435` "Buy one from the Shop"; subscribe action `:1168-1170,1591-1614`; no cost/narrowing preview |
| Subscription term defaults to shortest renewal | no | partial | no | `sensor-plan.ts:214-233` publishes cost/noise/duration; no default term selection in the UI |
| Forecast scorecard with horizon and skill | partial | partial | no | `info-desk.tsx:2050-2118` forecast-skill audit with counts and mean error; `:1943-1969` settlement check per forecast; no explicit horizon column |
| Strip trial with interval and "spans zero" | partial | partial | no | `info-desk.tsx:2121-2173` interval/confidence/replicates table; no "spans zero" text or "use in a decision" link |
| Duplicate active sensor refused | no | partial | no | No refusal surfaced in `info-desk.tsx`; acceptance criterion in the prompt but not implemented |
| Information cost reconciles with NAV | partial | partial | no | `info-desk.tsx:1500-1505` "Sensor residual in NAV … worth at most what you paid"; `:1177-1195` residual sum; no full reconciliation |
| Value-of-information shown only if published | partial | partial | no | No VOI figure anywhere; `info-desk.tsx:1500-1505` gives an honest cap instead of a guess |
| Decision ledger linking asset → decision → result | no | no | no | No decision ledger component; `decision-trace-panel.tsx` is a separate concern and is not wired here |
| In-dialog purchase receipt with band before/after | no | n/a | n/a | Generic `action-dialog.tsx:115,492`; no asset-row receipt |
| Glossary for confidence interval, fidelity, value of information | no | no | no | `glossary.ts:925-939` rumour/reliability-band/knowledge-flag; no confidence-interval, fidelity or VOI entry |
| AI information view of purchases and stale refusals | no | no | partial | AI cockpit raw job/log stream (`job-list.tsx:26-71`) |

## Gaps

- `src/_elysia/app/src/protocol.ts:2788` — `desks.information?: unknown` keeps the desk untyped on the wire; `observation.ts:3782` uses `putBounded`, so the UI parses defensively (`info-desk.tsx:1153-1174`), which limits a structured portfolio/band view.
- `src/_astro/src/components/game/info-desk.tsx:1355-1409` — the read-bands table shows a value and a band, but there is no "without the asset / with the asset" pair, so the prompt's central "watch a fuzzy number tighten" fantasy is only half delivered.
- `src/_astro/src/components/game/info-desk.tsx:2206-2386` — the Evidence drawer withholds the truth well but contains no purchase receipt, band before/after, renewal date or "Add another / Link to a decision" footer.
- `src/_astro/src/game/sensor-plan.ts:84-172,214-233` — `sensorRows` and `subscriptionPlans` publish noise multipliers, coverage and cost, but no expected narrowing figure is projected, so a purchase preview cannot show "estimated narrowing".
- `src/_astro/src/components/game/info-desk.tsx:1591-1614` — the Subscribe button opens the generic action with only `subscription_id`; there is no cash-after readout or term default in the desk.
- `src/_astro/src/components/game/info-desk.tsx:2121-2173` — strip trials show an interval and confidence but not whether it spans zero or which decision it can inform.
- No decision ledger exists tying an information asset to a sale/input decision and realized result; `decision-trace-panel.tsx` is not used by `InfoDesk`.
- `src/_astro/src/game/glossary.ts` — no `confidence-interval`, `fidelity` or `value-of-information` entry.
- `src/_astro/src/game/suggestions.ts:103-459` — no "feed expired" or "band is wide" card; `info-desk.tsx:1628-1649` expiry warning is desk-local.
- `src/_astro/src/components/game/info-desk.tsx:1223-1230` — the tabs are Inbox, Notebook, Sources & plans, Skill & value, Desk settings; there is no portfolio-first tab, so the "small portfolio" mental model is spread across three tabs.

## Proposed UX

- **Portfolio table (new, default tab):** one row per asset — sensor or feed — with type, what it covers, band before and after (both labelled estimates), cost, purchase date, freshness word + age, expiry and a Renew/Cancel action. Replace the current "Desk settings" default (`info-desk.tsx:1115,1223-1230`) with this table; keep settings as a tab.
- **Band-comparison card:** for the selected field/value, show two ranges side by side — "without this asset: 45–55%" and "with this asset: 48–52%" — both labelled "estimate", with a sentence "the hidden truth is never shown". Reuse `bandText` (`info-desk.tsx:522-533`) and `readBands` (`sensor-plan.ts:444-488`).
- **Purchase preview:** extend the `ChoreWizard` pattern (`program-application-wizard.tsx:90-140`) with Asset → Field/source → Review; Review shows cash cost, coverage, estimated narrowing, expiry and the decision it could inform, with cash-after beside price. Confirm opens the generic action form (`action-dialog.tsx:115,492`).
- **Receipt:** in-dialog asset row with id, band before/after, renewal date, "Add another" and "Link to a decision" (`action-dialog.tsx:115,492`).
- **Freshness strip:** word + age for each advice line; expired feeds keep "stale" on the advice itself and offer Renew beside the portfolio row — the existing expiry warning at `info-desk.tsx:1628-1649` becomes the strip.
- **Forecast scorecard:** keep the skill audit (`:2050-2118`) and add the forecast horizon and realized outcome column from the settlement check (`:1943-1969`).
- **Trial card:** keep the interval table (`:2121-2173`) and add "spans zero — no significant difference" text and a "Use in a decision" link that opens the input decision form.
- **Decision ledger (new tab):** information asset → decision it informed → date → realized result, with a value-of-information figure only when the engine publishes one; otherwise "unavailable". Reuse `LedgerTable`/`LedgerRow` patterns (`programs-desk.tsx:110-156`).
- **Duplicate-sensor refusal:** when an active sensor already covers the field, highlight that row and refuse with a reason, keeping the entered choice.
- **Empty state:** "No information assets. A sensor on one field is the cheapest first purchase; a feed adds market context."
- **Glossary + suggestions:** add confidence interval, fidelity and value-of-information entries; add "feed expired — renew" and "band is wide" suggestions that open the portfolio row.

## Data and server needs

- Type `desks.information` (`protocol.ts:2788`) with structured portfolio rows: asset id, type, field/source coverage, band before/after, cost, purchase day, freshness, expiry and renewal/cancel verbs.
- Publish `expectedNarrowing` as an estimate for a proposed sensor/feed purchase, with the basis and expiry; keep the truth withheld (`info-desk.tsx:1931-1935`).
- Publish a decision ledger of asset → informed decision → realized result; publish a VOI figure only if the engine can price it, else an explicit "unavailable" reason.
- Publish forecast horizon and realized outcome per forecast (the settlement check at `info-desk.tsx:1943-1969` already reads an outcome), and trial "spans zero" logic with a decision link.
- Publish duplicate-active-sensor refusal codes so the UI can highlight the existing row rather than silently accepting a second sensor.
- Keep the honest NAV cap (`info-desk.tsx:1500-1505`) — "a device is worth at most what you paid" — and reconcile information spend at the year boundary from the ledger.
- Apply `redactSeeds` (`observation.ts:269-278,5474`); cents, days, % and band bounds survive, seeds do not.
- No new desk is required — the Information desk, Shop and shared action dialog are the surfaces.

## Accessibility

- Keyboard path: Office → Information → Portfolio → asset → purchase dialog → Confirm; focus trapped and restored by `use-focus-trap.ts:7-58` and `action-dialog.tsx:312-313`.
- Bands are ranges but always carry numbers and a sentence; `bandText` (`info-desk.tsx:522-533`) and the `estimate` marker at `:1860-1862` are the model.
- No colour-only freshness: word + age + icon, matching `reliabilityBand` (`info-desk.tsx:598-606`) and the expiry badge (`:1846-1859`).
- Units everywhere: % moisture, $/bu, days, dollars with tabular figures; read-bands table at `:1355-1407` uses `tabular-nums`.
- Forecast and trial scores have text explanations beside the number (`:2113-2116` already says a small sample is noisy).
- Reduced motion removes band easing; new numbers appear at once (`juice.ts:4-16`).
- 360 px: portfolio becomes one stacked row per asset, bands are numbers plus a sentence, renew/cancel ≥44 px.
- Axe-clean with Information desk and purchase dialog open; names match visible content ("Subscribe", not `subscribe`) via `toolLabel` (`tool-labels.ts:42,66-67`).
- 8th-grade copy; glossary entries for confidence interval, fidelity and value of information before first use.

## Player mental model and learnability

- **Prerequisites:** a measurement is not the truth; advice can be out of date; information only pays if a decision uses it.
- **Likely misconception:** more information always means more profit, or a sensor reveals the exact value. The band card and decision ledger correct both: information narrows a range and only pays if a decision uses it — the current Evidence drawer already withholds the truth (`info-desk.tsx:2315-2317`).
- **First success:** seeing a band narrow and making one better-timed sale — today the "Read bands" table (`:1355-1409`) shows the band but not the before/after delta.
- **Teaching order:** one sensor → read the band → make a decision → a feed with lag → a forecast → a trial.
- **Safe practice:** practice mode with a cheap sensor and forgiving market; subscriptions cancelled before renewal (`info-desk.tsx:1591-1614` subscribe action; cancel verb to be surfaced).

## Usability risks

- **Band read as true value** - prevention: every band labelled estimate and truth never displayed (`info-desk.tsx:1931-1935,2315-2317`); recovery: explanation shows why a range remains.
- **Subscription renews unnoticed** - prevention: expiry date on row and warning before it (`:1628-1649`); recovery: cancel before date.
- **Trial over-read** - prevention: interval and "spans zero" in words; recovery: trial explainer.
- **Trust risk — cost settled but value not** - prevention: ledger separates spend from estimated value and says "unavailable" when the engine cannot price it; recovery: decision ledger lists what information informed.
- **Stale feed produces advice that looks fresh** - prevention: every advice line sourced from it carries "stale" and age; recovery: portfolio row offers Renew.
- **Expected narrowing read as a promise** - prevention: "estimated narrowing" with a range, never a point; recovery: portfolio table shows actual band after purchase.
- **Duplicate sensor accepted silently** - prevention: highlight existing active sensor on the same field and refuse; recovery: keep entered choice and explain the block.

## Emotional experience and pacing

- **Before:** curiosity and a budget.
- **During:** analytical focus — each purchase a small bet on a future decision.
- **After:** justification when a decision improves; buyer's remorse when a feed expires unused.
- **Peak and ending:** first decision that visibly improves because of information (juice 1–2); season review of spend vs outcomes is the ending (juice 0).
- **Feeling to remove:** spreadsheet fatigue. Every row must lead to a decision.

## Juice and feedback moments

- **Band tightens** (level 1): range shrinks to its new width with numbers settling; reduced motion: final numbers; sound: none.
- **Forecast scores** (level 2): score counts in and outcome line appears; reduced motion: final score; sound: soft tick, opt-in.
- **Trial concludes** (level 2): interval draws once and decision link lights; reduced motion: static interval; sound: low confirming note, opt-in.
- **Subscription expires** (level 1): row turns stale with age, no animation; reduced motion: same; sound: none.
- Decision surfaces (purchase Review) stay at level 1 (`juice.ts:11-15`).

## Open questions

- How many information assets can a student manage before the portfolio needs a filter? The desk currently slices the first 200 records (`info-desk.tsx:1128-1136`).
- Should the game show a value-of-information number if the engine can only estimate it? The prompt says no; the current UI shows an honest NAV cap instead (`:1500-1505`).
- Does a strip trial teach statistics better than a forecast score, or the other way round? Both tables exist today (`:2050-2118`, `:2121-2173`).
- Should "band before/after" be computed client-side from published noise multipliers (`sensor-plan.ts:214-233`) or projected by the engine? Client-side computation risks presenting an estimate as settled.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Purchases post real cash and create one bound asset with an id.
- [ ] Hidden truth never displayed; only bands and labels (`info-desk.tsx:1931-1935`).
- [ ] Expired feed advice marked stale and points at renewal.
- [ ] Duplicate active sensor on same field refused.
- [ ] Information costs reconcile with NAV at year boundary (`:1500-1505`).
- [ ] VOI appears only if published, otherwise "unavailable".
- [ ] A trial cannot be replayed for a second, different conclusion.
- [ ] No tool name, JSON or feed id on the desk; asset reads "Soil moisture sensor — Field A".
- [ ] Every number bounded and unit-labelled: cost, moisture %, $/bu, days; forecast value clamped, term defaulted.
- [ ] Deal visible before commitment: cost, coverage, estimated narrowing, expiry, decision informed.
- [ ] Purchase ends in-dialog with asset row and band change; axe clean; 360 px no horizontal overflow.
- [ ] A test names that a duplicate sensor is refused at the field.

## Core dependencies (out of scope)

- Sensor, subscription and advice fidelity multipliers are engine rules; the UI shows resulting bands, never the hidden truth (`sensor-plan.ts:214-233`).
- Purchase prices, renewal dates and lag are engine/catalog authority; the UI displays them.
- Forecast scoring and strip-trial statistics are engine models; the UI presents published results (`info-desk.tsx:2050-2173`).
- Information cost posting and NAV are engine authority; the UI reconciles the ledger (`info-desk.tsx:1177-1195,1500-1505`).
- Expected narrowing and value of information are not published today (`protocol.ts:2788`); showing them as settled numbers would require an engine/server projection and is not designed here.
- A true "band before/after" pair needs published bands for both states; computing one from noise multipliers in the UI would silently invent an engine estimate.
