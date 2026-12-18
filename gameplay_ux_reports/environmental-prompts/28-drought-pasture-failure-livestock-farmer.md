# Drought pasture failure livestock farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/28-drought-pasture-failure-livestock-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported. The current Animals desk does surface two of the drought's core numbers — a per-herd "Drought forage factor" and "Forage cover, N day(s)" on the Grazing panel, plus a rotation board with rest days, residual height and per-paddock kg/ha — and the Disaster desk carries an event card with a notice deadline, a document checklist and a recovery ledger (`src/_astro/src/components/game/animals-desk.tsx:1787-1802`, `:2422-2491`; `src/_astro/src/components/game/disaster-desk.tsx:68-156`). But there is no drought banner, no per-head water demand or multiplier line, no feed/water cover drawdown plan (the reserves card explicitly prints "Days of cover ... not published"), no aid eligibility/payout-state panel, and no drought season recap. The player can read that conditions are dry; they cannot yet plan, apply, or see what the drought cost.

## What the prompt asks for

- A single drought banner with event status, declared day, per-head water multiplier, pasture state and end condition.
- Pasture growth as a falling supply with a 30-day sparkline and grazing days remaining per paddock.
- Water card with source, per-head demand, the drought multiplier line and days of water cover.
- Feed reserves panel with feed/water cover in days, daily draw and a drawdown plan row.
- Reserve allocation with feed/herd pickers, a bounded amount defaulting to the cover gap, and cover-before→after preview.
- Disaster aid panel with eligibility yes/no and why, deadline, labeled expected payout and settlement states (submitted/pending/paid/rejected).
- Stock reduction and paddock-move actions with cover-day previews; only paddocks above a growth threshold offered.
- Named mortality: a drought death must be attributed to feed or water shortage, not disease.
- Plain-language warnings (cover < 7 days, near-zero growth, deadline within 3 days) and journal receipts.
- Work orders for feeding, hauling and moving, with crew coverage shown.
- A season recap that shows drought cost and what aid and planning recovered.
- Accessible at 360 px with 44 px targets, tabular units, named status and axe-clean behaviour.

## Current UX support

Legend: yes = dedicated player-facing surface; partial = reachable through a generic card/form/list; no = absent.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Drought banner with status, multiplier, pasture state | partial | partial | no | Grazing panel rows carry drought factor and cover but no banner, declared day or multiplier (`src/_astro/src/components/game/animals-desk.tsx:1763-1802`) |
| Pasture growth trend + grazing days remaining | partial | partial | no | Rotation board shows rest/residual/kg ha but no sparkline or grazing-days figure (`src/_astro/src/components/game/animals-desk.tsx:2422-2491`) |
| Feed and water cover in days | partial | partial | no | Herd Grazing panel shows "Forage cover N day(s)" while the reserve card states days of cover are not computed (`src/_astro/src/components/game/animals-desk.tsx:1795-1802`, `:2599-2602`) |
| Per-head water demand and drought multiplier line | no | no | no | Herd hints read feed/water reserve only; no per-head demand or multiplier (`src/_astro/src/components/game/animals-desk.tsx:276-310`) |
| Aid eligibility (yes/no + why) and deadline | partial | partial | no | Event card shows notice deadline and missing documents; no eligibility verdict (`src/_astro/src/components/game/disaster-desk.tsx:99-137`) |
| Expected payout estimate + settlement states | no | no | no | Recovery ledger shows ceiling/posted/remaining, not estimate or pending/paid/rejected (`src/_astro/src/components/game/disaster-desk.tsx:21-65`) |
| Draw reserves with bounded amount + cover preview | no | partial | no | Reserves card is read-only; drawing is a generic feed action (`src/_astro/src/components/game/animals-desk.tsx:2570-2605`; `src/_astro/src/game/action-catalog.ts:1097-1103`) |
| Reduce stock with cover-day preview | partial | partial | no | Herd sell tab shows cull quote and sale gate, no resulting cover (`src/_astro/src/components/game/animals-desk.tsx:2116-2129`) |
| Move stock to a better paddock | partial | partial | no | Rotation board offers graze/rotate/fence/water verbs, no growth-threshold comparison (`src/_astro/src/components/game/animals-desk.tsx:2479-2490`) |
| Mortality named by feed/water shortage | partial | partial | no | Alerts block lists messages; no cause-attributed mortality row (`src/_astro/src/components/game/animals-desk.tsx:1831-1851`; `src/_astro/src/game/language.ts:199-200`) |
| Warnings (cover < 7 d, deadline near) | partial | partial | no | Cover tone and notice deadline tone exist, but no consolidated warning set (`src/_astro/src/components/game/animals-desk.tsx:1795-1802`; `src/_astro/src/components/game/disaster-desk.tsx:99-108`) |
| Work-order and crew visibility | partial | partial | partial | Herd work card lists booked sessions and costs (`src/_astro/src/components/game/animals-desk.tsx:101-189`) |
| Drought season recap (cost vs aid) | no | no | no | Recap weather block has rain, gap, regime, heat dome only (`src/_astro/src/game/season-recap.ts:393-453`) |
| Empty state / next action | yes | partial | no | Pasture card and herd alerts have explicit empty copy (`src/_astro/src/components/game/animals-desk.tsx:2866-2901`, `:1835-1837`) |

## Gaps

- **No drought banner.** The Animals desk header and StatStrip carry general herd facts; the drought is a single row inside Grazing (`animals-desk.tsx:1763-1802`, `:879-888` in the apiary desk is the analogous strip but not drought-specific).
- **Cover days are deliberately withheld on the reserve card.** "no daily herd consumption is published beside the reserve, so cover days are not computed here" (`animals-desk.tsx:2599-2602`) — the player must cross-read the Grazing panel.
- **No per-head water multiplier.** The only water facts are a herd hint ("refill troughs") and apiary `waterL` (`animals-desk.tsx:284-287`; `src/_astro/src/game/apiary-plan.ts:273-276`).
- **No drawdown plan or reserve-allocation dialog.** Reserve card is a static `LineTable`; the only enabling verb is a generic `manage_bees`/`feed` form (`animals-desk.tsx:2570-2605`; `action-fields.ts:415`).
- **Aid state is incomplete.** The disaster event card shows filed acres, deadline, documents and recovery ledger but never a program eligibility verdict, expected payout estimate or application state (`disaster-desk.tsx:91-153`).
- **Aid copy points at a tool, not a screen.** "File the loss documents first" with a `next read` tool string (`disaster-desk.tsx:149-152`, `:239-242`) leaks internal vocabulary.
- **No cause-attributed drought death.** Journal explanations cover water-source cut-off (`src/_astro/src/game/language.ts:199-200`) but the herd page has no mortality history tying a loss to shortage (`animals-desk.tsx:1831-1851`).
- **AI cockpit cannot see drought calls.** `domainOfTool` has no bee/pasture/aid mapping, so these calls fall into `other` (`src/_astro/src/game/decision-trace.ts:5-103`).
- **No season recap for drought.** The apiary/animals enterprise rows count head and product units only (`src/_astro/src/game/season-recap.ts:965-999`, `:1001-1035`).

## Proposed UX

- **Animals desk > Drought banner.** A `StatusCard` at the top of the desk: "Drought declared — day 12", event flag, per-head water multiplier shown as a line from normal demand, pasture-growth chip and known end condition. If the engine withholds the end condition, print "end condition not published" rather than guessing.
- **Pasture card.** Reuse the existing rotation board and add a 30-day growth sparkline per paddock (`DateWindow`/`MetricGauge` from `src/_astro/src/components/common/game-ui.tsx`), with "grazing days left" derived only from published daily draw; otherwise show "not computed — no daily consumption published".
- **Water card.** Source, demand per head, the multiplier line and water cover days, each labelled with its source; a single drought status that reconciles the banner, card and herd Grazing panel.
- **Feed reserves panel.** Add a drawdown-plan row: cover before → after in days, daily draw restated, feed/herd pickers, amount bounded by reserve on hand and defaulting to the cover gap. Reuse the **action dialog** with a preview and a draw receipt.
- **Disaster aid panel.** Program rows with eligibility yes/no *and why*, deadline, expected payout as a labeled estimate, and a settlement-state word (submitted/pending/paid/rejected) with an expected date. Reuse **Records** and the **inbox** for the application receipt; never show an unsettled payout as cash.
- **Stock actions.** Herd > Sell extends the existing cull quote with the resulting cover days; Pasture > Move lists only paddocks above the growth threshold, with the reason for each disabled row.
- **Primary flow.** Notice banner → read cover gap → open draw/aid dialog → preview cover and payout → confirm → see receipt in journal → plan next week from suggestions.
- **Empty state.** "No drought declared. Pasture and water cards show normal growth and demand."

## Data and server needs

- A typed `desks.pasture`/`desks.disaster` projection: currently the apiary slice is typed `unknown` (`src/_elysia/app/src/protocol.ts:2742`), so the UI cannot rely on field names without defensive parsing.
- Per-herd drought factor, per-head water demand and its normal/drought values, daily feed/water draw, and a paddock growth history to draw a sparkline.
- Aid program id, name, eligibility verdict with reason, deadline, filed/pending/paid/rejected state and payout estimate with its band.
- Mortality rows with cause (`feed shortage`, `water shortage`, `disease`) and the day/event that drove them.
- Redaction/privacy: program documents and neighbour/landlord ids stay behind the desk; show document names and deadlines, not raw ids or file contents.

## Accessibility

- Keyboard path: banner → pasture/reserves card → action dialog → confirm; focus returns to the banner. The existing herd page already implements arrow-key tab navigation and roving focus (`src/_astro/src/components/game/animals-desk.tsx:1961-1979`).
- Status uses words and icons ("drought", "aid pending"), never brown/amber alone; reserve meters already pair an Estimate/Reported badge with the gauge (`animals-desk.tsx:527-565`).
- mm, kg, L, days and currency with tabular figures; estimates labeled.
- Reduced motion: sparklines snap to the latest value; dust/heat haze decorative and off by default.
- 360 px: banner, pasture and aid panels stack in one column with no horizontal overflow; Apply/Draw/Sell targets at least 44 px; axe-clean with the aid panel open.

## Player mental model and learnability

- **Prerequisites:** plants need water to grow; animals need feed and water; drought makes both scarce.
- **Likely misconception:** the herd's water need is fixed. The multiplier line beside normal demand corrects this.
- **First success:** drawing reserves and applying for aid before the herd is short, and watching cover climb.
- **Teaching order:** drought status → raised demand → pasture failure → reserves → stock reduction → aid, by doing through one dry spell.
- **Safe practice:** Practice mode with a short dry spell; draw and aid are previewed, sale is receipted.

## Usability risks

- **A shortfall notice ignores the multiplier** - prevention: the notice and water card read one demand figure with a source label; recovery: detail shows the calculation and flags any place the multiplier is not applied.
- **Aid assumed to save the herd** - prevention: payout labeled an estimate with "pending" beside it; recovery: panel shows what happens if rejected.
- **A drought death blamed on disease** - prevention: mortality line names feed/water shortage; recovery: history attributes each loss.
- **Trust risk: cover days differ between cards** - prevention: one published cover figure with its source; recovery: detail explains why the reserve card still says "not computed".
- **Disabled Apply with no reason** - prevention: ineligible program says "deadline passed" or "documents missing"; recovery: panel points to the next open window.
- **Pending payout read as paid** - prevention: a settlement word beside the estimate, never a settled amount; recovery: status row keeps the expected date.

## Emotional experience and pacing

- **Before:** uneasy watching — no rain, a falling grass line.
- **During:** a tightening decision space, with aid paperwork as a mundane, real hope.
- **After:** exhaustion and relief if the herd holds; heavy honesty if stock had to go.
- **Peak and ending:** the day aid settles or rain returns; the ending is the recap. Remove false optimism — never show an unsettled payout.

## Juice and feedback moments

- **Drought declared** (level 1): banner appears with multiplier line and flattening sparkline; reduced motion: banner and values in place; sound: none.
- **Reserves update** (level 2): cover bar settles and daily draw is restated; reduced motion: final values; sound: none.
- **Aid settles** (level 3, milestone): payout row locks to its settled amount with a receipt, once; reduced motion: static receipt; sound: one soft chime, opt-in.

## Open questions

- Should the aid payout be forecast before applying, and how wide should the range be?
- Is the drought's end condition known to the player or discovered?
- When should stock reduction appear as a **suggestion** card instead of a player-found action?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Drought banner shows status, per-head multiplier and pasture state together.
- [ ] Pasture failure is visible as falling growth with grazing days remaining.
- [ ] Feed and water cover update after every draw or sale.
- [ ] Aid eligibility, deadline and payout state are distinct with dates.
- [ ] A drought death names feed or water shortage as cause.
- [ ] Feed, herd, paddock and program are pickers; amount is bounded and defaults to the gap.
- [ ] Cover before → after appears in every draw, move and sale preview and receipt.
- [ ] The Animals desk has no horizontal overflow at 360 px; axe reports no serious/critical violations.

## Core dependencies (out of scope)

- Drought event flags, per-head demand multipliers, pasture growth, reserve cover and mortality are engine-owned; the UI only displays published values.
- The nightly herd pass owns consumption and deaths; the UI previews and reports, never simulates.
- Disaster-aid eligibility and payout are engine settlement; the UI never invents a number or a settlement state.
- Any value the engine does not publish keeps an honest "not published" state rather than a UI estimate.
