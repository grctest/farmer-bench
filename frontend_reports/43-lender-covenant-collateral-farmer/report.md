# The lender-covenant and collateral farmer

## Verdict
**Playable with manual fallback.** Lender tools are reachable through More Tools, and collateral can now be pledged by typing an asset or lot id that is visible in the Records directory, instead of the field being hidden. There is still no collateral picker, covenant dashboard or review-window view, and the Guided dialogs for these tools expose no fields. No runtime behavior was re-probed; this pass is a frontend source review.

## Player loop
- Read lender, credit and obligation status: covenant ratios, borrowing base, review windows, rating and pending disbursements.
- Pledge eligible collateral, release liens when free, and request credit or draw the operating line against the resulting headroom.
- File the lender package inside each review window and keep the line from freezing or rolling badly.
- Handle distress (emergency micro-credit, returned payments, supplier holds, denial records) without damaging the rating.
- Reconcile applications, disbursements, interest, fees, debt, cash and NAV across clean, breached and denied seasons.

## Required actions
- Read: `get_lender_status`, `get_credit_status`, `get_upcoming_obligations` (incl. `whatIf=true guaranteePct=...`).
- Collateral and credit: `pledge_collateral`, `release_lien`, `request_credit`, `borrow_operating_line`.
- Review: `file_lender_package`.
- Distress: `request_emergency_micro`, `record_returned_payment`, `clear_supplier_hold`, `record_credit_denial`.

## UX coverage
| Action | Guided Farm | Manual | AI | Gap |
|---|---|---|---|---|
| Lender, credit, obligation status | More tools reads | Yes - read tools, output in Inbox | Generic run only | No covenant or borrowing-base dashboard |
| Covenant what-if | More tools | Yes - numeric what-if fields | Generic run only | No ratio table or headroom display |
| Pledge collateral | More tools specialist; no fields | Partial - `collateralId` free text (ids from Records), `loanId` text | Generic run only | No collateral picker or eligibility ranking |
| Release lien | More tools specialist; no fields | Partial - `collateralId` free text | Generic run only | No lien list to release from |
| Request credit / borrow line | More tools specialist | Partial - amount fields work; collateral and product guidance absent | Generic run only | No underwriting or guarantee calculator |
| File lender package | More tools specialist | Yes - permissive document key/value schema | Generic run only | No document checklist or window countdown |
| Distress actions | More tools specialist | Partial - product picker; supplier text; amounts work | Generic run only | No distress panel |
| Advance the clock | Yes | Yes | Yes - the runner advances automatically | None |

## Critical gaps
- **No lender chore in Guided.** Every finance action is reachable only through the specialist fallback in More Tools (`src/_astro/src/game/action-catalog.ts:624-640`), and with no required argument group their dialogs render no fields (`action-catalog.ts:544-561`; `src/_astro/src/components/game/action-dialog.tsx:104-117`).
- **Collateral is typeable but not selectable.** `pledge_collateral` and `release_lien` read `collateralId` (`src/farmbench/tools/registry/finance-credit.ts:747-790`). The field is now visible in Manual (`src/_astro/src/components/forms/schema-form.tsx:732-754`), and candidate ids (machine, structure or inventory lot) are copyable from Records (`src/_elysia/app/src/sessions/records.ts:135-184`; `src/_astro/src/components/game/records-dialog.tsx:94-103`). But there is no `collateral` record kind, so the field gets no picker, no eligibility ranking (for example the warehouse receipt a grain lot needs) and no current-lien badge.
- **No lender dashboard.** Covenant inputs/results, borrowing base, review window, package completeness, rating and guarantee pricing exist only as `get_lender_status` Inbox prose (`src/farmbench/tools/registry/finance.ts:1304-1530`).
- **No review-window countdown or lien-sale warning.** Deadlines appear only in the generic journal list, and nothing warns that a sale would touch pledged collateral.
- **The context has no lender model.** `TurnContext` exposes `records` but no collateral or lender entity (`src/_elysia/app/src/protocol.ts:647-671`).
- **No ruleset or opening scenario.** New Farm accepts seed, blind seed and horizon (`src/_astro/src/islands/GameScreen.tsx:542-569`), but not a scenario or ruleset (`src/_elysia/app/src/protocol.ts:516-533`).

## Recommended UX
- Add a **Lender** card: covenant table (actual, threshold, headroom, breach status), borrowing base, review-window countdown, rating, package checklist and guarantee quote, with What-if controls.
- Add a collateral pledge wizard launched from Holdings: rank eligible assets by advance value, show existing liens, and Pledge / Release buttons that prefill `collateralId`.
- Extend the entity mapping (or the dialog) so `collateralId` is a picker over eligible machines, structures and receipted lots.
- Add lien badges to sellable assets and holdings rows, with a warning when a sale would touch pledged collateral.
- Add a distress panel for emergency micro-credit, returned payments, supplier holds and denial records.
- Render lender status reads as structured tables (not Inbox prose) and persist them between turns.

## Priority
P1 - credit access is a whole-farm lever; the collateral half is now typeable but still unguided, and every lender action runs from Manual.

## Acceptance script
1. Start a Manual session; call `get_lender_status`, `get_credit_status` and `get_upcoming_obligations`; confirm ratios, headroom and review window in the Inbox.
2. Open `pledge_collateral`: confirm `collateralId` is a visible text field with no picker, copy a machine/lot id from Records, and stage the pledge.
3. File a lender package through the document form; confirm the status shows the filed documents.
4. Request a small operating-line draw without collateral; confirm cash/debt move once.
5. Advance to a review day and read the covenant result in the Inbox.
6. Run `release_lien` with the pledged id shown by `get_lender_status`; confirm the lien is released.
7. Open More Tools and confirm the lender actions are generic specialist entries with no dedicated dashboard.

## Core dependencies (out of scope)
- Every required tool exists in the registry (`pledge_collateral`, `release_lien`, `request_credit`, `borrow_operating_line`, `file_lender_package`, `get_lender_status`, ...); no core tool is missing.
- Known core issue carried from the prompt, not re-audited here: M-43-1 (Medium) - `eligibleCollateralFromState` hardcodes livestock/insured-crop collateral to zero, so those classes cannot raise the borrowing base.

## Post-pass update
- **What changed since the first pass:** Entity-key fields no longer disappear: Manual renders a hinted text input when no entity options exist (`src/_astro/src/components/forms/schema-form.tsx:732-754`), and the Records directory lists every id-bearing object with a Copy id control (`src/_elysia/app/src/sessions/records.ts:135-184`; `src/_astro/src/components/game/records-dialog.tsx:94-103`). Entity mapping covers matching keys (`src/_astro/src/game/entity-options.ts:69-94`), More Tools lists every available finance tool, Shop/Records are reachable, and New Farm accepts seed/horizon (`src/_astro/src/islands/GameScreen.tsx:606-629, 542-569`). The verdict moved from **Not playable** to **Playable with manual fallback**.
- **What still blocks it:**
  - Frontend-fixable: no covenant/borrowing-base dashboard, collateral picker or lien list; Guided finance dialogs collect no arguments; no review-window countdown or lien-sale warning; distress actions are ungrouped; status reads are Inbox prose.
  - Core dependencies: M-43-1 (livestock/insured-crop collateral contributes zero to the borrowing base). No core tool is missing.
