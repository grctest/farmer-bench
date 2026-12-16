# Ecosystem credit integrity - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/55-ecosystem-credit-integrity-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the engine has a complete enrollment, verification, settlement, NAV, permanence and expiry model with tools to match, but the dashboard offers only generic program records and one free-text settle form; there is no portfolio, verification card, permanence banner or paper-versus-verified distinction anywhere.

<!-- test-run-evidence:start -->
## Test run evidence

> 2026-12-16 · `ux_playwright/specs/environmental-prompts/55-ecosystem-credit-integrity-farmer.e2e.ts` · 12 expected · 2 unexpected · 0 flaky · 223 s · seed per test, Guided Farm, slot 1

| Test | Outcome | Evidence |
|---|---|---|
| the Guided Farm reads as plain language, with no JSON or tool names | verified | passed end to end; probe annotation: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS |
| an expensive or irreversible action shows a preview before it is confirmed | verified | passed end to end |
| a turn result is visible in the farm journal and can be inspected | verified | passed end to end |
| The portfolio shows enrolled enterprises, accrued and verified units, status and NAV | UNEXPECTED FAIL | Error: records are published · expect(received).toBe(expected) // Object.is equality · Expected: true · Received: false (artifact: ux_playwright/.campaign/artifacts/chunk-024/environmental-prompts-55-e-a02e0-ified-units-status-and-NAV-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-024/environmental-prompts-55-e-a02e0-ified-units-status-and-NAV-/error-context.md) |
| Enrollment requires a recorded practice and shows the commitment and permanence terms | gap holds | gap: there is no enrollment dialog - enroll falls into the generic specialist form with no enterprise picker, no acre bound, no commitment term and no permanence terms (action-catalog.ts:2634-2670); the legacy catalog-term tool skips duplicate, stacking and acreage guards (ECO-03) and the crop eligibility is caller-declared (ECO-02) [assertion: Error: expect(locator).toBeVisible() failed] |
| Verification compares credits to practice and lists gaps when it fails | gap holds | gap: there is no verification card - the generic receipt prints a code, not the evidence checklist or the gap list the engine returns (advanced-systems.ts:2129-2205); verification accepts agent-authored log strings as evidence (ECO-01) and does not bind evidence to the enrolled field (ECO-15) [assertion: Error: expect(locator).toBeVisible() failed] |
| A permanence reversal and record expiry produce a visible clawback with a cause | gap holds | gap: there is no permanence banner - the clawback and expiry are computed by the engine but surface only as raw record fields or notices, never as an amount with a cause and a record link (ecosystem-markets.ts:680-722,833-929); cancelling a non-breached record is a no-op (ECO-11) [assertion: Error: expect(locator).toBeVisible() failed] |
| NAV labels the credit value as an estimate until sale | UNEXPECTED FAIL | Error: the ecosystem credit bucket is in NAV · expect(received).toBe(expected) // Object.is equality · Expected: "number" · Received: "undefined" (artifact: ux_playwright/.campaign/artifacts/chunk-024/environmental-prompts-55-e-eaadd--as-an-estimate-until-sale-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-024/environmental-prompts-55-e-eaadd--as-an-estimate-until-sale-/error-context.md) |
| Unpublished credit values show an honest unavailable state | gap holds | gap: unpublished credit values are omitted rather than shown as unavailable with a reason [assertion: Error: expect(locator).toBeVisible() failed] |
| No raw enterprise id appears; the enterprise is a picker and acres are bounded to the… | gap holds | gap: no enrollment form exists with an enterprise picker and acres bounded to the eligible parcel - recordId is a plain text field with no entity family (action-fields.ts:897-900); claimed acres are only bounded by the field, not the practice area (ECO-05) [assertion: Error: expect(locator).toBeVisible() failed] |
| Enrolled, verified and estimated units are visually distinct everywhere; NAV is… | gap holds | gap: nothing distinguishes accrued, verified and estimated units - the prompt's central trust rule has no visual carrier, and the NAV has no estimate label [assertion: Error: expect(locator).toBeVisible() failed] |
| Enrollment ends in a receipt with the commitment and next verification date, and a… | gap holds | gap: no enrollment receipt exists with the commitment and next verification date, and no permanence reversal names a cause and clawback [assertion: Error: expect(locator).toBeVisible() failed] |
| At 360 px the portfolio stacks without horizontal overflow and status is a word plus… | gap holds | gap: there is no portfolio table to stack at 360 px, and no credit status rendered as a word plus icon [assertion: Error: expect(locator).toBeVisible() failed] |
| A test names the "enrolled is not verified" case and asserts the gaps list renders | gap holds | gap: enrolled and verified units are not shown side by side, and no gaps list renders for an unverified record [assertion: Error: expect(locator).toBeVisible() failed] |

- **New truth** - Probe annotation on `the Guided Farm reads as plain language, with no JSON or tool names`: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS
- **New truth** - `The portfolio shows enrolled enterprises, accrued and verified units, status and NAV` fails before its gap marker: Error: records are published · expect(received).toBe(expected) // Object.is equality · Expected: true · Received: false.
- **New truth** - `NAV labels the credit value as an estimate until sale` fails before its gap marker: Error: the ecosystem credit bucket is in NAV · expect(received).toBe(expected) // Object.is equality · Expected: "number" · Received: "undefined".



### Notes

- 2 tests share one cause: nested keys are dropped from the turn `details` projection (sessions/manager.ts:337-350) - `get_ecosystem_markets` returns `records` as an array and `get_nav_breakdown` returns `components` as an object, so the portfolio test sees `Array.isArray(markets['records'])` as `false` (`Expected: true · Received: false`) and the NAV test sees `components['ecosystemCredits']` as `undefined` (`Expected: "number" · Received: "undefined"`).
<!-- test-run-evidence:end -->

## What the prompt asks for

- See the portfolio: enrolled enterprises, credit balances by kind, verification status and how credits sit in NAV.
- Enroll deliberately: a recorded practice, understood commitment, acres bounded to the eligible parcel and expected accrual shown.
- Watch credits accrue per acre-year with the rate and payment visible.
- Pass verification: credits checked against practice, a failed check naming what was missing and how to fix it.
- Respect permanence: reversal triggers clawback, records expire, with live consequences rather than dead helpers.
- Price the NAV: credits appear with their basis and uncertainty, not as cash.
- Score the season: the recap separates paper credits from verified ones.
- Accessibility: credit kinds labelled not colour-coded, status word plus icon, tabular units, a persistent focusable permanence banner, stacked cards at 360 px, an "estimate" in the NAV accessible name.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Portfolio: enterprises, balances, status, NAV | no | partial | partial | `get_ecosystem_markets` returns records with `navCents` and `pendingClawbackCents` plus totals (`advanced-systems.ts:293-350`), but no desk renders them; records appear only as generic `EntityRecordView` rows and program sections (`programs-desk.tsx:32-35,429-451`) |
| Enroll land with a real practice and bounded acres | no | partial | partial | `enroll_ecosystem_market` (`advanced-systems.ts:1997`) and season enrollment (`programs.ts:1511`) exist; the UI is the generic specialist form (`action-catalog.ts:2634-2670`) with no enterprise picker and no acre bound |
| Per-acre-year accrual with rate visible | no | no | partial | `ecosystemCreditUnits` prices acres against a per-acre-year rate (`ecosystem-markets.ts:129-152`); `creditsIssued` is persisted on the record (`advanced-systems-state.ts:293-333`) but never shown |
| Verification with gaps and a fix path | no | partial | partial | `verify_ecosystem_credits` returns `accepted` and `reasons` (`advanced-systems.ts:2129-2205`; `ecosystem-markets.ts:425-464`); the generic receipt prints a code, not a gap list |
| Permanence: clawback and expiry visible | no | no | partial | Clawback (`ecosystem-markets.ts:833-881`), pending clawback (`:892-929`) and expiry (`:680-722`) are computed; only the raw field could surface through a record |
| NAV with basis and uncertainty | no | partial | partial | `ecosystemNavCents` (`ecosystem-markets.ts:638-657`) reaches the tool and the market slice "Ecosystem credits" (`market-desk.tsx:1069-1073`), typed `unknown` (`protocol.ts:1451`); no estimate tag or basis line |
| Season recap separates paper from verified | no | no | no | `season-recap.ts` has no ecosystem input; the market slice is a single number |
| Enrollment receipt | no | partial | no | The shared receipt stage shows money lines only (`action-dialog.tsx:883-983`); no commitment or next verification date |
| Empty state and teaching | no | no | no | No ecosystem surface exists to hold one |
| Accessibility: labelled kinds, focusable banner | no | partial | no | Generic record tables are semantic; there is no credit surface, banner or estimate-labelled NAV |

Legend: yes = dedicated player-facing surface; partial = reachable through a generic form, list or record; no = absent.

## Gaps

- No ecosystem desk: `DESKS` in `office-dialog.tsx:252-283` registers certification and programs but nothing for credits, so the portfolio has no home.
- The only curated action is settle (`action-catalog.ts:1282-1287`); enroll and verify fall into the generic specialist bucket (`action-catalog.ts:2634-2670`) with raw `action`-style fields.
- `recordId` is a plain labelled text field (`action-fields.ts:897-900`); it has no entity family, so `entityOptions` never turns it into a picker (`action-catalog.ts:2085-2109`).
- The ecosystem slice is bounded but untyped (`protocol.ts:1451`; `observation.ts:899-916`), so no component can read credits, acres or clawback safely.
- Program records are read with regex-on-keys heuristics for timeline, financials, spot check and NAV delta (`program-plan.ts:256-282,364-407,476-563,564-593`), which is fragile for credit semantics.
- Nothing distinguishes accrued, verified and estimated units; the prompt's central trust rule has no visual carrier.
- Failed verification, reversal and expiry live only in notices; the journal does not group them into a permanence story.
- The season recap cannot separate paper credits from verified ones because no credit rows are passed to it.

## Proposed UX

- **Ecosystem desk** under the Programs & certification office (not a new top-level): a header strip `Enrolled 3 · Verified 2 · Pending clawback 120 credits · NAV $4,200 (est.)` where each chip focuses the matching row.
- **Portfolio table**, one row per record: practice chip with icon, enterprise/field, acres, credit kind, `Accrued` and `Verified` in two distinct columns (verified stamped, accrued dotted), status chip as word + icon (enrolled, verified, rejected, expired), NAV with an `est.` tag, next verification date and expiry. At 360 px each row becomes a stacked card with a label before every value.
- **Enrollment dialog** (ChoreWizard, 2 steps): enterprise picker showing acres and practice status; acres default to the eligible parcel and are bounded to it; commitment term is a labelled select; a permanence-terms block in plain words; Review shows expected units per year (labelled estimate), commitment length and the clawback rule before Enroll.
- **In-dialog receipt**: parcel, practice, acres, expected units (estimate), commitment, next verification date, with "Enroll another" and "Done".
- **Verification card**: what is checked as an evidence checklist, evidence on file with dates, last result, and on failure the gap list ("40% of units lacked a grazing log") with a fix link. Verify is disabled with the reason beside it ("no practice record for 2024"), never silently.
- **Permanence banner**: persistent, keyboard-focusable landmark: "A reversal on parcel P-3 would claw back 120 credits and expire the 2024 record." with the amount, the cause and the affected record link.
- **Payment ticket**: accrual, verified share, price per unit, payment and fees, with the realized total; it is the counterweight to the NAV estimate.
- **Empty state**: "No enrolled land. Stewardship practices on real acres generate credits - enroll a parcel to begin."
- **Primary flow:** open the desk -> scan portfolio and flags -> enroll (picker, bounded acres, terms, review, receipt) -> watch accrual -> verify -> read the payment ticket -> heed the permanence banner.

## Data and server needs

- Add a typed `ecosystem` desk slice to `DeskViews`: record id, program, field, practice, acres, credit kind and unit, `creditsIssued`, verified units, status, `measurementUncertaintyPct`, `permanenceYears`, `endsYearIndex/Day`, last verification, `navCents`, `pendingClawbackCents` (all already on state or computed in `ecosystem-markets.ts:638-657,892-929`).
- Publish the program catalog fields the dialog needs: label, credit unit, rate per acre-year and settlement price (`ecosystem-markets.ts:40-48,380-397`).
- Give `recordId` an entity family (or a dedicated credit-record picker) so `entityOptions` fills it; bound `acres` to `ecosystemFieldPracticeEligible`'s parcel (`ecosystem-markets.ts:243-300`).
- Return the verification evidence checklist and reasons in a stable shape for the card (`verifyEcosystemCreditsFromState`, `ecosystem-markets.ts:557-637`).
- Surface clawback and expiry notices with record id, credits and cause so the banner and journal can quote them.
- Feed the recap: credits by kind, verified share, NAV, realized payments and clawbacks.
- Keep caller-declared economics out: rate, units and price stay engine-derived, and the UI shows `ignoredArgs` if a caller sends them.

## Accessibility

- Credit kinds and status are text + icon; colour is never the only carrier.
- Acres, units and money use tabular figures with units (`ac`, credits, `$`).
- The permanence banner is a focusable landmark with an accessible name that includes the amount and the record; NAV's accessible name includes "estimate until sale".
- Keyboard path: desk -> portfolio row -> verification card / enrollment dialog -> review -> confirm -> receipt, with focus returned to the row; Escape closes and never traps.
- Reduced motion: the NAV line updates in place and the status chip swaps text; no count-up is required to read a value.
- At 360 px the portfolio stacks with no horizontal overflow and the enrollment fields are 44 px; the dialog is axe-clean with no serious or critical violations.

## Player mental model and learnability

- **Prerequisites:** some farm practices store carbon or protect water; a buyer pays for that; the payment depends on proof.
- **Likely misconception:** "enrolling is the same as earning" - enrollment creates a record, while credits accrue and verify from practice, so the portfolio separates the three columns from the first screen.
- **First success:** enrolling a small parcel and seeing the first accrual line land under its acres.
- **Teaching order:** portfolio -> enroll -> accrual -> verify -> payment -> permanence, each unlocked only when the previous one has a value.
- **Safe practice:** practice mode with one parcel and one credit kind; enrollment is reversible before the first verification, and the dialog says so.

## Usability risks

- **Paper enrollment is assumed to pay** - prevention: accrued and verified units sit side by side with different treatments; recovery: the verification card lists the gaps.
- **The NAV number is read as cash** - prevention: the basis line and the `est.` tag; recovery: the payment ticket shows realized value.
- **A clawback feels like a bug** - prevention: the permanence banner states the cause and amount before it happens; recovery: the ledger shows the clawback event with its record.
- **Trust risk: a free-text note decides settlement** - prevention: the evidence checklist is visible before Verify; recovery: the verification result names what counted.
- **Expected units are read as a payment** - prevention: "expected" and the estimate tag on the review; recovery: the receipt's verified share.
- **Verify is disabled with no reason** - prevention: the missing item is printed next to the button; recovery: the fix link stays on the card.

## Emotional experience and pacing

- **Before:** quiet idealism - the player wants to be a good steward.
- **During:** careful bookkeeping as practices are matched to evidence, with one honest frustration when a check fails.
- **After:** the satisfaction of a verified balance, or resolve to fix the record.
- **Peak and ending:** the peak is a verification pass that stamps the units; the ending is the season NAV with its verified share. Remove the sense that this is a free-money button.

## Juice and feedback moments

- **First accrual posts** (level 2): the units tick into the ledger row with the acres named in the line; reduced motion: final units; sound: a soft ledger tick, opt-in.
- **Verification passes** (level 3, milestone): the status chip flips to verified and the evidence checklist checks off one item at a time; reduced motion: a static checked list; sound: one clean chime, opt-in.
- **Payment settles** (level 2): the ticket posts and the NAV line moves to its new value; reduced motion: final numbers; sound: a single cash-register click, opt-in.

## Open questions

- How much of the counterfactual ("would this have happened anyway?") should a student see before it becomes a lecture?
- Should credits be sellable at any time, or only after verification - and what does the ledger look like in each case?
- How should a permanence reversal be taught without feeling punitive: a rehearsal, a forecast, or a grace record?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The portfolio shows enrolled enterprises, accrued and verified units, status and NAV.
- [ ] Enrollment requires a recorded practice and shows the commitment and permanence terms.
- [ ] Verification compares credits to practice and lists gaps when it fails.
- [ ] A permanence reversal and record expiry produce a visible clawback with a cause.
- [ ] NAV labels the credit value as an estimate until sale.
- [ ] Unpublished credit values show an honest unavailable state.
- [ ] No raw enterprise or record id appears; the enterprise is a picker and acres are bounded to the eligible parcel with a default.
- [ ] Enrolled, verified and estimated units are visually distinct everywhere; NAV is labelled an estimate until sale.
- [ ] Enrollment ends in a receipt with the commitment and next verification date, and a permanence reversal names its cause and clawback.
- [ ] At 360 px the portfolio stacks without horizontal overflow and status is a word plus icon.
- [ ] A test names the "enrolled is not verified" case and asserts the gaps list renders.

## Core dependencies (out of scope)

- Credit rates, accrual, verification, clawback and expiry are engine authority (`ecosystem-markets.ts`); the UI displays them and never recomputes.
- NAV treatment and payment settlement remain engine finance and market systems.
- Evidence requirements are engine certification rules; the UI presents the checklist and the verdict.
