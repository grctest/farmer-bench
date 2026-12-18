# Lender, covenant and collateral farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/43-lender-covenant-collateral-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported.** The Finance desk already gives the borrower a credible lender relationship: a header that publishes cash, debt, NAV, operating line, borrowing base and next covenant check day (`src/_astro/src/components/game/finance-desk.tsx:1114-1126`), a Lender shelf that names enforcement, advance, receipted grain and each pledged lot's value/receipt/payoff/lien state (`src/_astro/src/components/game/finance-desk.tsx:240-352`), a Borrowing-base panel with collapser, headroom and lien (`src/_astro/src/components/game/finance-desk.tsx:1240-1333`), and covenant rows that carry `ok`/`watch`/`breach`/`unknown` states (`src/_astro/src/game/finance-plan.ts:322`, `src/_astro/src/components/game/finance-desk.tsx:194-209`). It is not yet the promised covenant board: there is no threshold/current/headroom/next-check table per test, no pledge/release receipt with before-and-after base, and guarantee quotes, package checklists and distress recovery are mostly generic actions or absent. Engine rules (covenant math, underwriting, lien authority) are correctly read-only.

## What the prompt asks for

- See what the lender sees: live NAV, covenant inputs and results, borrowing base, review windows, rating, pending disbursements and a side-effect-free what-if.
- Keep covenants green: show which test is near its threshold, what breach does, and the waiver fee or rate step-up before it happens.
- Manage collateral honestly: pledge eligible assets, release liens, show headroom, never sell a liened asset by accident.
- Pass review windows: file a complete lender package on time and understand incomplete-package effects on limits and spread.
- Price guarantees: compare a government-guaranteed product against a what-if calculator and know whether the quote posts.
- Handle distress well: emergency micro credit, returned payments, supplier holds, recorded denials with visible recovery paths.
- Reconcile credit access across a clean, a breached and a denied season (applications, disbursements, loans, line, interest, fees, cash, debt, NAV).
- Deal visible before commitment: base before/after, covenant headroom after, fee and rate in the pledge and credit dialogs.
- In-dialog receipt: pledge, release, filing and credit requests end on a receipt with "Do another", not a toast.
- Empty state and teaching: "Draw your first line", then "Pledge one asset"; explain covenant, base, collateral, guarantee and spread on first use.
- Accessibility: keyboard Finance→board→dialog, focus trap/restore, non-color covenant status, tabular units, 360 px, 44 px targets, axe-clean.

## Current UX support

Legend: **yes** = surface exists and is named for this feature; **partial** = reachable only through a generic tool form, a flat fact or a raw slice; **no** = nothing in the dashboard.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Lender header with rating/base/review/covenants | partial | partial | no | Header publishes base, covenant check day, cash/debt/NAV (`src/_astro/src/components/game/finance-desk.tsx:1114-1126`, `:1218`). |
| Covenant board with threshold/headroom/next check | partial | partial | no | `covenantRows` yields status only; `CovenantBadge` shows `ok/watch/breach/unknown` (`src/_astro/src/game/finance-plan.ts:322`, `src/_astro/src/components/game/finance-desk.tsx:194-209`). |
| Borrowing base + headroom + lien | yes | yes | no | Derived headroom gauge and lien badge with honest "not published" (`src/_astro/src/components/game/finance-desk.tsx:1240-1333`). |
| Collateral shelf (value, advance rate, lien holder, release condition) | partial | partial | no | Pledged-lots table shows value/receipt/payoff/lien but no advance rate or release condition (`src/_astro/src/components/game/finance-desk.tsx:281-349`). |
| Pledge / release / pay off / release lien | partial | yes | no | Actions exist (`pledge_collateral`, `release_lien`, `pay_off_lien`); shelf exposes Pay off only when `payoffReady` (`src/_astro/src/game/action-catalog.ts:1368-1391`, `src/_astro/src/components/game/finance-desk.tsx:327-343`). |
| Package checklist / review windows | no | partial | no | No checklist surface; finance calendar and obligations are generic deadline rows (`src/_astro/src/components/game/finance-desk.tsx:847-852`, `src/_astro/src/game/finance-plan.ts:744`). |
| Guarantee quote vs request (what-if) | no | partial | no | No quote card; underwriting is a generic action; glossary explains covenant/collateral only (`src/_astro/src/game/glossary.ts:363-375`). |
| Emergency micro credit + distress tray | partial | partial | no | Emergency card shows cap, period/annual rate, due day, default receipt and recovery copy (`src/_astro/src/components/game/finance-desk.tsx:413-695`). |
| Credit-access reconciliation (season) | partial | partial | no | NAV breakdown, credit-line panel and carryover year boundary, but no applications↔disbursements table (`src/_astro/src/components/game/finance-desk.tsx:1176-1216`, `:1432-1465`). |
| Receipt in the dialog | yes | yes | no | Shared step/preview/receipt stages; irreversible acknowledgement (`src/_astro/src/components/game/action-dialog.tsx:115`, `:194-198`, `:787-834`). |
| "Not published" honesty for missing values | yes | yes | no | `NOT_REPORTED`, "needs collateral and borrowed", "no borrowing base" states throughout (`src/_astro/src/components/game/finance-desk.tsx:192`, `:1241-1249`). |
| AI cockpit lender job view | no | no | partial | Decision trace lists calls/rejections but no covenant/pledge deltas (`src/_astro/src/components/game/decision-trace-panel.tsx:30-48`). |

## Gaps

- **No covenant board.** `covenantRows` returns a status letter only (`src/_astro/src/game/finance-plan.ts:322`); no threshold, current value, headroom number or next-check date is projected per test, so "keep it green" is unteachable.
- **Collateral shelf omits advance rate and lien holder.** The pledged-lots table shows value, receipt, payoff and lien state but not the engine's advance rate or the release condition (`src/_astro/src/components/game/finance-desk.tsx:288-347`).
- **Raw engine ids on a player surface.** Pledged lots render as `font-mono` lot ids (`src/_astro/src/components/game/finance-desk.tsx:316-318`), and the emergency loan id is printed (`src/_astro/src/components/game/finance-desk.tsx:548`).
- **No guarantee quote or what-if.** No card distinguishes a quote from a posted credit; the glossary defines covenant/collateral but not guarantee (`src/_astro/src/game/glossary.ts:363-375`).
- **No package checklist or review-window calendar.** Only generic deadline rows exist (`src/_astro/src/components/game/finance-desk.tsx:847-852`).
- **Credit reconciliation is partial.** NAV and credit line are shown, but applications, decisions, disbursements and fees are not tied together per season.
- **No pledged-asset sale block.** The shelf shows a lien but does not block a sale outlet and name the payoff (`src/_astro/src/components/game/finance-desk.tsx:327-343`).

## Proposed UX

Reuse the Finance desk and the shared `ActionDialog`, `Receipt`, `MetricGauge`, `LedgerTable`, and plan queue — no new desk.

- **Lender header** already publishes the right chips; add a covenant-light cluster (clear/watch/breach/unknown) with an icon + word + headroom number, and label the "next covenant check day" with its date in words.
- **Covenant board** as a table under `CovenantBadge`: test name, threshold, current value, headroom, status word, last Night check, next check and the remedy (cure window/waiver fee/rate step-up) — the `covenant-cure` glossary entry already exists (`src/_astro/src/game/glossary.ts:1044`). A "not published" input shows status `unknown`, never clear.
- **Collateral shelf** extends the existing pledged-lots table with advance rate, pledged value and release condition; group pledged assets under "Pledged" with lien holder. Pledge/Release dialogs show engine value, advance rate, base before→after and headroom after, then end on the shared in-dialog receipt (`src/_astro/src/components/game/action-dialog.tsx:492-506`).
- **Guarantee quote card** as a visually distinct, "quote only — not a commitment" panel with a bounded 0–100% step-5 slider and a separate `Request` button; the slider never mutates state. The request posts through the shared underwriting action and its receipt shows the fee that actually posted.
- **Package checklist** reuses `CalendarStrip` and the More Tools/records surfaces: each document with due date, received/missing state and a plain effect on limits or spread, with `Prepare/File` opening `file_lender_package`.
- **Distress tray** reuses the existing Emergency card and inbox: returned payments, supplier holds and denials each show amount, cause, rating effect and one recovery action; every denial keeps provenance in the journal.
- **Credit-access reconciliation** as a season `LedgerTable`: applications (decision), disbursements, interest, fees, cash, debt and NAV, with an honest "not published" line for anything the engine does not expose (`src/_astro/src/components/game/finance-plan.ts:443`).
- **AI cockpit strip**: `lender action · collateral lot · base Δ · covenant status · rejected code`, linked to decision-trace rows.

**Mode standard.** Guided Farm teaches the lender relationship at juice level 2 (a pledge stamp, a covenant-watch light, a review-passed beat at 3); the board is warm and explanatory but never animates during a base or fee decision. Manual stays at level 1 — precise borrowing-base figures, focus and inline validation, no celebration — so an expert can draw, pledge and reconcile quickly. The AI cockpit is a control room at level 0–1: it shows the underwriting call, the pledged lot, the base delta and the rejected code with no stamps, no sound and no anthropomorphic "lender mood". Autonomy is always labeled (`Human`, `AI-assisted`, `Practice, unranked`) beside the covenant status so a scored breach is never confused with a practice one. The same `SaleGateBanner` and in-dialog receipt grammar serve all three, with only motion, density and tone changed by surface.

## Data and server needs

- Project a `LenderDeskView` that already carries pledged lots, advance, receipted grain, enforcement and next check day (`src/_elysia/app/src/sessions/observation.ts:1628`, mounted at `:3757`). Add per-test covenant fields (name, threshold, current, headroom, status, last/next check) and per-lot advance rate, lien holder and release condition.
- Publish the package document set with due dates and limit/spread effects, and the guarantee quote inputs (percentage, fee, rate/limit, "quote only" flag).
- Publish distress events with amount, cause, rating effect and recovery action, including denials with reason.
- Publish a credit-access reconciliation table per season; mark unpublished figures explicitly rather than defaulting to zero.
- Keep covenant formulas, underwriting, guarantee pricing, lien enforcement, NAV and ledger invariants in the engine; the UI reads and labels them.
- Redaction/privacy: lot and loan ids are farm-internal; show human names with id only in a title/disambiguator, never as the primary label (`src/_astro/src/components/game/finance-desk.tsx:316-318` is the current violation to correct).

## Accessibility

- Keyboard path: Finance desk → covenant row/shelf row → dialog → confirm; focus trapped and restored on Escape (`src/_astro/src/components/game/action-dialog.tsx:264-271`).
- Covenant status carries badge word + uppercase variant + headroom number, never color alone (`src/_astro/src/components/game/finance-desk.tsx:194-209`).
- Money tabular with `$` units, percentages to one decimal, dates written out; gauges carry "· derived" labels (`src/_astro/src/components/game/finance-desk.tsx:133-139`).
- NAV/credit tables have captions and headers; the base gauge has a text equivalent.
- Reduced motion disables warning pulses and count-ups; numbers land on settled values (`src/_astro/src/styles/global.css` reduced-motion block).
- 8th-grade copy; covenant, borrowing base, collateral, guarantee and spread explained on first use via handbook chips (`src/_astro/src/game/glossary.ts:363-375`, `:1044`).
- At 360 px the header chips, board and shelf stack in one column with no horizontal overflow; row/shelf verbs are ≥44 px; accessible names match visible content; axe clean on the desk and an open pledge dialog.

## Player mental model and learnability

- **Prerequisites:** a loan has terms; a lender can require conditions; assets can secure debt; net worth is not cash.
- **Likely misconception:** a covenant is a formality, or a guarantee quote is an approval. The board must show thresholds and headroom and the quote card must say "not a commitment"; the breach remedy is the correction.
- **First success:** pledging one asset and watching the base rise with a receipt.
- **Teaching order:** operating line → covenant and headroom → package/review → pledge/release → guarantee quote vs request → distress/recovery.
- **Safe practice:** practice mode; every pledge, draw and release previewed; what-if never mutates state.

## Usability risks

- **What-if mistaken for a request** — prevention: visually distinct quote card + separate Request button; recovery: request receipt shows the posted fee.
- **Breach discovered only at Night** — prevention: all-day headroom with a watch threshold; recovery: breach card with cure cost.
- **A liened asset sold by mistake** — prevention: block sale and name the loan/payoff; recovery: release then sell.
- **Trust risk — quoted guarantee fee read as posted** — prevention: label "quote only" and separate from receipt; recovery: receipt shows posted fee.
- **Disabled-option risk** — a release action stays visible, disabled with "loan balance not zero", and links to repayment.

## Emotional experience and pacing

- **Before:** the serious calm of a borrower with books in order.
- **During:** careful reading of a covenant and package; a spike at a breach alert.
- **After:** relief when a window passes clean; resolve when remedying a breach.
- **Peak and ending:** passing review with the line renewed is the peak; the credit reconciliation is the ending. Remove the fear of opaque rules — every test shows its number.

## Juice and feedback moments

- **Collateral pledged** (level 2): the shelf row stamps "Pledged" and the base bar extends; reduced motion: static bar; sound: soft stamp, opt-in.
- **Covenant watch** (level 2): light changes with headroom and remedy; reduced motion: static light; sound: one low note, opt-in.
- **Review passed / line renewed** (level 3): checklist folds complete and line refills; reduced motion: static; sound: quiet completion, opt-in.
- **Lien released** (level 2): chip clears and sale block lifts; reduced motion: static; sound: none.

## Open questions

- How much of the covenant formula should a student see — the ratio or just the headroom?
- Should the guarantee product ever post the quoted fee, or remain a teaching quote?
- Is a first-season breach too punishing, or the lesson that sticks?
- Does a visible "not published" covenant input teach honesty or read as a bug to novices?

## Acceptance criteria

- [ ] A student completes the core task without reading JSON or a tool name.
- [ ] Expensive/irreversible actions have preview and confirmation (`src/_astro/src/components/game/action-dialog.tsx:194-219`).
- [ ] Result is visible in journal/inbox and inspectable.
- [ ] What-if values are visibly separate from live values and never mutate state.
- [ ] Each covenant shows threshold, current value, headroom, status and next remedy.
- [ ] Shelf shows engine value, advance rate, pledged value, lien holder and release condition.
- [ ] A liened asset cannot be sold from any outlet; the block names loan and payoff.
- [ ] Guarantee quote is labeled as a quote and request is a separate action.
- [ ] Reconciliation ties applications, disbursements, interest, fees, cash, debt and NAV.
- [ ] Amounts are bounded by headroom/cap, unit-labelled and defaulted; over-limit error appears at the field.
- [ ] Loan/asset/document are pickers with human labels; no raw id or tool name on the Lender surface.
- [ ] Pledge ends in an in-dialog receipt; a test names base rise + liened state everywhere.
- [ ] With the pledge dialog open: axe clean, focus trapped then returned, 360 px no overflow.

## Core dependencies (out of scope)

- Covenant definitions, thresholds, tests, remedies, waiver fees and rate step-ups are engine rules.
- Eligible collateral, advance rates, borrowing base and lien enforcement are engine authority.
- Underwriting, credit products, guarantee pricing, caps, denial reasons and disbursement timing are engine rules.
- Package requirements, review windows and rollover decisions are engine state; NAV/ledger postings and invariants are engine truth.
- Any value the engine does not publish (e.g. private approval odds) keeps an honest unavailable state rather than a UI estimate.
