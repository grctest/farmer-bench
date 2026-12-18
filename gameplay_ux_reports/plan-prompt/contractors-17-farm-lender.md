# Farm lender - gameplay UX analysis

> Re-audited 2026-12-18 against the current FarmBench dashboard for `gameplay_ux_prompts/plan-prompt/contractors-17-farm-lender.md`, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`. Every reference below was relocated this run; older line numbers are retired.

## Verdict

Partially supported: the lender is the deepest finance system in the engine - review-window package terms, seven covenants, liens, standing bands and guarantee pricing - and the Finance desk already shows a lender shelf, credit line, borrowing base, collateral and covenants, but there is still no package checklist, review timeline, standing badge, guarantee quote or action cards, so the six documents and the 80% limit / +1 point spread consequence stay invisible before filing. No previously reported gap is fixed this run. The projection still carries only pledged collateral, advance, covenant day and enabling tools (`src/_elysia/app/src/protocol.ts:1862-1873`; `src/_elysia/app/src/sessions/observation.ts:1628-1654`), the standing band is still only visible as a raw number on the post-default receipt (`src/_astro/src/components/game/finance-desk.tsx:660-689`), and the covenant table still leads with the raw record id (`finance-desk.tsx:1980-1990`). The filing tool remains a raw form with year-stamped document keys and a verified accountant artifact requirement (`src/farmbench/tools/registry/finance-credit.ts:602-736`).

## What the prompt asks for

- Build a credit relationship: request credit, file a complete six-document package inside the day 1-30 review window, and keep the operating line healthy.
- Make the day-306 covenant check a real, legible event with seven covenants and five thresholds shown as gauges.
- Teach the cost of gaps: an incomplete package means a lower limit and a higher spread; a breach means a waiver fee and a step-up.
- Protect the borrower: a pledged asset blocks its sale until the lien is released, never silently netted.
- Show the four standing bands and how real behaviour moves terms.
- Guided Farm: Finance -> Lender desk with a credit-health header, package checklist, review-window timeline, covenant dashboard, pledge and lien-release flows, standing badge, and denial / returned-payment / supplier-hold cards.
- Manual: the credit tool set (`request credit`, `file lender package`, `pledge collateral`, `release lien`, `record credit denial`, `record returned payment`, `clear supplier hold`), package status, covenant results, guarantee quote and lender detail.
- AI cockpit: a trace of reading working capital, D/NAV and current ratio, filing inside the window, pledging collateral and facing the day-306 check, with a decision line recording the terms before and after.

## Current UX support

Legend: yes = a dedicated, legible path in that mode; partial = reachable through a generic desk, form or raw value but not taught, gated or reconciled; no = nothing player-facing.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Deadlines visible | partial | partial | partial | Obligations panel from `obligationRows` (`src/_astro/src/components/game/finance-desk.tsx:852,1679`; `src/_astro/src/game/finance-plan.ts:967-1025`); the payroll/line/covenant days come from `get_lender_status` (`src/farmbench/tools/registry/finance.ts:274-278`); covenant check chip (`finance-desk.tsx:1120-1122`). |
| Credit metrics against thresholds | partial | partial | partial | Credit-line panel (`finance-desk.tsx:1176-1215`); borrowing base (`finance-desk.tsx:1240-1260`); `COVENANT_THRESHOLDS` (`src/farmbench/engine/lender.ts:97-102`) is not rendered as threshold markers. |
| Six-document package checklist | no | no | no | `LENDER_PACKAGE_DOCUMENTS` (`lender.ts:70-77`) and `lenderPackageStatus` (`lender.ts:117-127`); no package surface in `finance-desk.tsx`. |
| Review-window timeline (1-30 / 275 / 306) | no | no | no | Window rule (`lender.ts:130-160`); only generic deadline rows exist. |
| File the package | no | partial | partial | `file_lender_package` (`finance-credit.ts:602-736`); it is not a curated action in `action-catalog.ts`, so it is only a raw form. |
| Standing band | no | no | no | `lenderStandingBand` (`lender.ts:1305-1318`) and band haircuts (`lender.ts:367-378`); `LenderDeskView` carries no band (`protocol.ts:1862-1873`). |
| Covenant dashboard | partial | partial | partial | Covenants table (`finance-desk.tsx:1950-2010`); `covenantRows` (`finance-plan.ts:322-361`); breach math and cure (`lender.ts:485-541,548-569`). |
| Collateral pledge and lien | partial | partial | partial | Pledged-lot shelf (`finance-desk.tsx:278-345`); borrowing-base lien line (`finance-desk.tsx:1240-1260`); `pledge` / `release_lien` actions (`action-catalog.ts:1364-1386`). |
| Guarantee quote | no | no | no | `guaranteePricingCents` (`lender.ts:1344-1367`), fee 150 bps and discount 200 bps (`lender.ts:1320-1323`); priced inside `get_lender_status` extras (`finance.ts:1628-1740`) but never shown in `_astro`. |
| Denial / returned payment / supplier hold | no | no | no | Tools exist in `finance-credit.ts` (`record_credit_denial` 738, `record_returned_payment` 1128, `clear_supplier_hold` 1210); no card or copy in `_astro`. |
| Terms before -> after filing | no | no | no | The engine re-prices the line (`lender.ts:390-410`); the receipt stage shows only generic money lines (`src/_astro/src/components/game/action-dialog.tsx:1043-1090`). |
| AI decision line on terms | no | no | partial | Generic trace rows (`src/_astro/src/components/game/decision-trace-panel.tsx:48-57`); no lender-specific delta line. |

## Gaps

- No package checklist: the six documents (`lender.ts:70-77`) and the computed missing list (`lender.ts:117-127`) are never shown, so a student cannot see what to produce, where, or how many are attached.
- The filing form is a raw specialist tool: `file_lender_package` demands year-stamped document keys and a verified projection artifact id (`finance-credit.ts:602-736`), yet it has no curated action, no source links and no "why this document" copy.
- No pre-filing terms comparison: the engine prices complete versus incomplete packages at 80% limit and +1 point spread (`lender.ts:58-61`) plus the band haircut (`lender.ts:367-378`), but nothing shows both options side by side before commitment.
- The standing band is invisible: `LenderDeskView` projects pledged lots, advance, covenant day and enabling tools only (`protocol.ts:1862-1873`; `observation.ts:1628-1654`), so STRONG / STABLE / WATCH / RESTRICTED never appears as a badge or a change announcement - the only place a standing value surfaces is the post-default receipt (`finance-desk.tsx:660-689`).
- No guarantee quote: the fee, the 2.00% rate discount and the break-even are never offered as a decision, even though `get_lender_status` already prices them (`finance.ts:1628-1740`).
- Covenant comprehension is thin: the table shows id, threshold, actual, derived status and days left (`finance-desk.tsx:1950-2010`), but status is inferred client-side (`finance-plan.ts:268-361`), with no plain-language explanation, no summary of the five key thresholds, no waiver fee, no step-up and no day-306 results sheet.
- The review window is not drawn: days 1-30, the line due at 275 and the check at 306 live in scattered deadlines, not in one season strip.
- Collateral protection is implicit: `payoffReady` and `lienReleased` appear in the shelf (`finance-desk.tsx:311-345`), but a sale outlet shows no "sale blocked - lien active" badge with the release path, so a blocked sale can look like a bug.
- Denial, returned payment and supplier hold are records only, with no explanation of cause, fee or next valid move.
- Enforcement is a bare badge: "Enforcement active" (`finance-desk.tsx:255-260`) carries no explanation of what the lender can do or how to exit.
- The lender shelf shows raw lot ids in mono (`finance-desk.tsx:314-320`) rather than asset names and lien status as the picker label.
- `AIScreen`: the trace lists `file_lender_package` and `pledge_collateral` as tool names with no terms-before/after or metric checks.
- (new) The covenant table's primary label is the raw record id in mono (`finance-desk.tsx:1980-1990`), so the lender's own covenant names are secondary at best - contrary to the prompt's "documents and covenants are named in the lender's words".

## Proposed UX

- **Lender desk (Finance -> Lender):** a header with the standing badge, line limit, spread, next deadline and four metric chips - working capital, debt/NAV, current ratio, capex headroom - each with its threshold and a pass / watch / breach word.
- **Package checklist:** six rows with document name, source ("Accountant projection", "Insurance office"), status (missing / ready / attached / stale), a deep link to produce it, and a progress ring counting attached documents; a stale row names why it expired.
- **Review-window timeline:** a season bar shaded for days 1-30, the line due at 275 and the covenant check at 306, with today's marker and a text deadline list beside it.
- **File preview:** two aligned term cards - `Complete package: limit $X, spread Y%` versus `Incomplete: 80% limit, +1.0 point spread, $Z limit` - with the missing documents listed under the second and the cash and collateral involved.
- **Filing receipt:** the settled limit and spread before -> after, the band used, the package status and the next deadline, staying until dismissed.
- **Covenant dashboard:** seven rows with name, threshold, current value, status word and a one-sentence explanation; the five key thresholds summarised on top as gauges. A breached row shows the $250 waiver fee, the +1 point step-up, the cure deadline and what cures it.
- **Collateral ledger:** pledged assets with lien holder, value, release conditions and a sale-blocked badge; the sale outlet repeats the block with a `Release lien` path.
- **Guarantee quote:** "Pay $X to reduce your rate by 2.00% - break-even in N months" with a confirm, sourced from `guaranteePricingCents`.
- **Action cards:** denial (reason, effect, next eligible application), returned payment (fee, cause, supplier hold) and supplier hold (cause, proof, clearance).
- **Request-credit form:** a bounded whole-dollar amount defaulted to the cash shortfall, a purpose select, unit labels and a live cash-after readout.
- Primary flow: cash warning -> lender desk -> read metrics -> assemble documents -> file in the window -> read the terms receipt -> manage covenants -> day-306 results.

## Data and server needs

- Extend `LenderDeskView` (`protocol.ts:1862-1873`; built at `observation.ts:1628-1654`) with `standingBand`, `rating`, `lineLimitCents`, `spreadPts`, package `{complete, missing, filedKeys}`, review-window dates, covenant rows with threshold / actual / status / explanation, the guarantee quote and per-lot sale-block state. Values must come from `lender.ts` and `get_lender_status` (`finance.ts:1500`), never recomputed in the browser.
- Publish the covenant thresholds and the 80% / +1 spread constants through the existing exports (`lender.ts:58-61,97-102`) so copy and numbers cannot drift.
- Add a package-document source map (document -> producing tool and record) so each checklist row can deep-link.
- Map lender error codes plus package and covenant codes to player copy with the next action.
- Carry the waiver fee and step-up into the journal as typed lines so the day-306 sheet and the ledger agree.
- Project the guarantee quote (`lender.ts:1344-1367`) rather than pricing it in the UI.

## Accessibility

- Covenant gauges pair a number, a threshold and a word; red/amber/green is never the only signal.
- The season timeline has a text list of deadlines beside the bar, and today's marker is written out.
- Money in dollars with grouped digits; ratios as "0.6 (limit 0.6)" with a hint; percentages labelled "spread".
- The package checklist is a real list with statuses read by screen readers; the progress ring has a text count.
- Dialogs trap focus and return it; the filing receipt is announced in a polite live region.
- Reduced motion removes sliding timeline markers; the date text remains.
- At 360 px the metric chips, checklist and covenant rows stack in one column with no horizontal overflow, and row-level actions are 44 px targets.

## Player mental model and learnability

- **Prerequisites:** the student understands cash, debt and a simple ratio, and knows the lender has a review window.
- **Likely misconception:** "an incomplete package just delays the loan." It still files, at the 80% limit and +1 point spread; the preview shows both options side by side.
- **First success:** assemble all six documents and file a complete package inside days 1-30, then see the terms update on the header.
- **Teaching order:** the credit metrics, the package checklist, the review timeline, covenants, then collateral and liens.
- **Safe practice:** the package status and covenant dashboard are read-only until filing, so a student can study the thresholds first.

## Usability risks

- **Filing incomplete without realising the cost** - prevention: the preview shows full terms versus 80% limit and +1 spread; recovery: the filing receipt lists exactly what was missing.
- **Selling pledged collateral** - prevention: the ledger shows the sale-blocked badge and lien holder; recovery: the sale is blocked with the lien amount and a release path, never silently netted.
- **Missing the day-306 covenant check** - prevention: gauges turn amber before failing and reminders fire at 10 and 3 days; recovery: the results sheet lists the waiver fee, the step-up and the cure path.
- **Trust risk - a derived covenant status presented as engine truth** - prevention: the table says status is derived unless the record states one (`finance-desk.tsx:1955-1958`); recovery: the day-306 sheet shows the engine result beside the derived one.
- **Trust risk - spread read as a percentage of nothing** - prevention: a dollar example on the header ("+1.0 point on a $40,000 line is about $400 a year"); recovery: the journal shows the settled interest.
- **A missing metric read as zero** - prevention: a covenant with no value says "not measured yet" with its source, never "0"; recovery: the row links to where the value comes from.

## Emotional experience and pacing

- **Before:** financial anxiety - the season is expensive and cash is thin.
- **During:** responsible stewardship - assembling documents and watching deadlines.
- **After:** relief at a healthy line, or accountability at a breach with a cure plan.
- **Peak and ending:** filing the complete package is the peak; the day-306 covenant sheet is the ending. Remove the feeling that the lender is an opponent instead of a relationship.

## Juice and feedback moments

- **Package progress ring** (level 1): the ring counts documents as each is attached; reduced motion: same count; sound: none.
- **Terms update after filing** (level 2): the limit and spread settle on the header with a journal line; reduced motion: final values; sound: stamp click, opt-in.
- **Covenant check** (level 3, milestone): each gauge resolves to pass or fail with its explanation; reduced motion: final states; sound: none.
- **Lien block on sale** (level 1): the sale stops with the lien amount and a release button; reduced motion: same; sound: none.

## Open questions

- Do students understand spread and limit as money, or do the terms need a worked dollar example?
- Is the day-306 check far enough away to feel like a planning horizon rather than a surprise?
- Should a breach be recoverable within the year, or is next-year planning the honest lesson?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can file a lender package inside the window and see their terms change.
- [ ] The six documents and their sources are visible, with missing items clearly marked.
- [ ] An incomplete package shows the 80% limit and +1 point spread before and after filing.
- [ ] The day-306 check lists each covenant's result and any waiver fee.
- [ ] A pledged asset cannot be sold until the lien is released, and the path is clear.
- [ ] The guarantee quote shows both the fee and the rate discount with a break-even.
- [ ] Standing bands move on real events and are visible.
- [ ] Fees and spreads post once and survive the year boundary.
- [ ] Denial, returned payment and supplier hold each have a specific recovery path.
- [ ] No raw tool name, package id or JSON appears on the desk; documents and covenants are named in the lender's words.
- [ ] The filing receipt states the line limit and spread before -> after and remains on screen until dismissed.
- [ ] At 360 px the desk has no horizontal overflow, and axe reports no serious or critical violations with the filing dialog open.

## Core dependencies (out of scope)

- Credit pricing, covenant math, collateral valuation and guarantee economics are engine-owned (`lender.ts`; the lending night pass); the UX presents them faithfully.
- The lender catalog is a stub with no named lender; a named provider identity is catalog/content work.
- Full tax and accounting depth belongs to the accountant engagement; the lender desk only consumes the projection it produces.
- Enforcement and default consequences are engine rules; the UI can only explain the state.
