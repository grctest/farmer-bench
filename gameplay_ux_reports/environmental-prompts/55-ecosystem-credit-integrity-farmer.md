# Ecosystem credit integrity - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/55-ecosystem-credit-integrity-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - enrollment, verification and settlement exist as engine tools and the Market desk shows a two-fact ecosystem slice, but there is no portfolio, no verification card, no permanence banner and no honest NAV line, so paper and verified credits are indistinguishable to the player.

## What the prompt asks for

- A portfolio of enrolled enterprises with credit balances by kind, verification status, and their place in NAV.
- Deliberate enrollment: a recorded practice, acres, commitment period, expected accrual and permanence terms before commit.
- Visible per-acre-year accrual from real enrolled acres, with the rate and payment.
- Verification that compares credits to practice, passes or lists the gaps and the fix.
- Permanence with live consequences: a reversal triggers clawback, records expire, and the banner explains the amount and cause.
- NAV that labels the credit basis and the uncertainty, and never reads as cash.
- A payment history and ticket: accrual, verified share, price, payment and fees.
- A season recap that separates paper credits from verified ones.
- Honest unavailable states for unpublished credit values.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Portfolio with balances and status | partial | partial | no | One generic slice `market-desk.tsx:731`; records array collapses to `records: N rows` `market-depth.tsx:594-610`; detail only via Market records `market-desk.tsx:736-760` |
| Enroll with practice, acres, commitment | partial | partial | no | `enroll_ecosystem_market` tool `advanced-systems.ts:1920-2000`; no curated action `action-catalog.ts:866-871`; generic form `action-dialog.tsx:88-110` |
| Accrual with rate and payment | no | no | no | `ecosystemCreditPaymentCents` `ecosystem-markets.ts:762-783` never rendered; slice shows `settlementQuoteCents: 0` `observe-views.ts:1359-1377` |
| Verification card with gaps | partial | partial | no | `verify_ecosystem_credits` tool `advanced-systems.ts:2052-2140`; the rejection reasons appear only in the tool result |
| Permanence banner / clawback | partial | partial | no | Pending clawback computed `advanced-systems.ts:301-310`, `ecosystem-markets.ts:785-860`; only visible if the tool is called; programs desk clawback rows `programs-desk.tsx:121-130` |
| NAV line with basis | partial | partial | no | Credits are inside total NAV via scoring `scoring.ts:94-97`; finance shows a total only `finance-desk.tsx:773-800`; no credit line or estimate label |
| Payment history | no | no | no | No payment view; `donations`/payment records are not in the slice |
| Season recap paper vs verified | partial | partial | no | Generic terminal NAV rows `season-recap.ts:193-213`; no paper/verified split |

Legend: yes = first-class surface for the requirement; partial = data, a generic form or a fragment exists; no = nothing in the dashboard.

## Gaps

- The ecosystem slice hardcodes `settlementQuoteCents: 0` and `evidenceLogged: 0` for every record (`observe-views.ts:1359-1377`) - zeros where the value is unknown, which reads as "worthless" rather than "not available".
- `EngineSlice` renders at most twelve flattened facts (`market-depth.tsx:594-633`), so a record array becomes a row count and the player never sees acres, status, credits issued or uncertainty.
- Enrollment is only reachable through the tool index; the curated Market verb list has settle but not enroll or verify (`action-catalog.ts:866-871`).
- The enrollment form requires `loggedActions` as free-text action names and a `practice` string (`advanced-systems.ts:1928-1945`); nothing in the UI lists valid practices or evidence actions, so the player must read JSON to succeed.
- Verification failures return `reasons` in the tool result (`advanced-systems.ts:2120-2135`), but the action dialog shows only a generic outcome banner; no persistent card lists the missing evidence.
- Permanence is invisible until it fires: `ecosystemPendingClawbackCents` (`ecosystem-markets.ts:844-860`) is computed only inside `get_ecosystem_markets`, and expiries (`ecosystem-markets.ts:624-667`) are never announced.
- No per-record NAV, and no `estimate` label - the total NAV simply includes the credits (`scoring.ts:94-97`).
- No accrual/payment history, so the player cannot audit what was paid for which acres.

## Proposed UX

Primary flow on an **Ecosystem desk** (a sub-tab of Market, or its own office tab):

1. **Portfolio table** - one row per enrollment: enterprise, practice, `acres`, `accrued 84 u`, `verified 60 u`, a status chip (`enrolled`, `verified`, `expired`, `rejected`), and `NAV $1,240 est.`. Enrolled and verified units sit in adjacent columns so paper cannot hide behind a single number.
2. **Enrollment dialog** - program picker with a plain practice description, acres (defaulting to the field's acreage), commitment years, expected units/year labeled `estimate`, permanence terms in plain language, and the registry fee. Eligible practices come from the engine, not a free-text box.
3. **Verification card** - what is checked, the evidence on file, the last result, and on failure a gap list with a fix link per gap (`missing habitat note -> open practice record`).
4. **Permanence banner** - persistent at the top of the desk: "A reversal on P-2 would claw back 120 credits and expire the 2024 record." Amount, cause, and the deadline are on the banner; it is focusable and never dismissible while pending.
5. **NAV line** - `Ecosystem credits: $1,240 (estimate until sale) · 60 verified of 84 issued` with the basis in a tooltip; the total NAV stays the settled number.
6. **Payment ticket** - accrual, verified share, price, payment, fees, posted to the journal with the record id.
7. **Empty state** - "No enrolled land. Stewardship on real acres generates credits - enroll a parcel to begin." with the enroll verb.

Progressive disclosure: a new player sees one parcel, one credit kind and the accrual line; verification and the permanence banner appear on the first verified record; the NAV line unlocks once a credit exists.

## Data and server needs

- A typed `ecosystem` desk view carrying the record fields already in state - practice, acres, status, creditsIssued, creditUnit, uncertainty, permanenceYears, dates (`advanced-systems-state.ts:294-319`) - plus per-record `navCents` and `pendingClawbackCents` from `get_ecosystem_markets` (`advanced-systems.ts:295-310`).
- Replace the hardcoded zeros in `observe-views.ts:1359-1377` with real values or an explicit `null` and an unavailable reason.
- Verification gap payload (`reasons`) persisted per record, not only returned in the tool envelope.
- A browse endpoint for eligible programs/practices and their required logged actions (`requiredActionsForPractice`, `ecosystem-markets.ts:230-240`), so the enrollment form can be a picker.
- Expiry and reversal notices projected into alerts and the journal; season recap counters for issued, verified and clawed-back units.

## Accessibility

- Credit kinds and statuses are words plus icons, never colour alone; status is `verified` not a green dot.
- Units, acres and money use tabular figures with units; estimates carry the word `estimate`.
- The permanence banner is keyboard-focusable and announced with `role="status"`; it does not auto-dismiss.
- The portfolio table has captions and row headers, and works at 200% zoom without horizontal loss of the status column.
- Reduced motion: NAV updates in place and the verified chip swaps without a pulse.
- Glossary entries for permanence, clawback, verification and accrual, linked from each use.

## Player mental model and learnability

- **Prerequisites:** some practices store carbon or protect water, someone pays for that, and payment depends on proof.
- **Likely misconception:** "Enrolling is the same as earning." The portfolio separates enrolled, accrued and verified in three columns, and the first verification shows why.
- **First success:** enrolling a parcel and seeing the first accrual line land in the ledger.
- **Teaching order:** portfolio -> enroll -> accrual -> verify -> payment -> permanence.
- **Safe practice:** practice mode where enrollment is reversible before the first verification and the first verification has complete evidence.

## Usability risks

- **Paper enrollment is assumed to pay** - prevention: enrolled and verified units side by side with the status chip; recovery: the verification card lists the gaps.
- **The NAV number is read as cash** - prevention: `estimate until sale` on the line and the basis in a tooltip; recovery: the payment ticket shows realized value.
- **A clawback feels like a bug** - prevention: the permanence banner states the cause and amount before it fires; recovery: the ledger shows the clawback event with its record id.
- **Trust risk: a free-text note marker decides settlement** - prevention: surface the evidence checklist and who counted it; recovery: the verification result names exactly what counted.

## Emotional experience and pacing

- **Before:** quiet idealism about stewardship.
- **During:** careful bookkeeping as practices are matched to evidence, with a small tension at each verification.
- **After:** the satisfaction of verified credits, or resolve to fix the record.
- **Peak and ending:** the peak is a verification pass; the ending is the season NAV with its paper/verified split. Remove the sense that this is a free-money button.

## Juice and feedback moments

- **First accrual posts** (level 2): the units tick into the ledger with the acres named; reduced motion: final units; sound: one soft ledger tick, opt-in.
- **Verification passes** (level 3): the status chip turns to verified and the evidence list checks off; reduced motion: static check list; sound: one clean chime, opt-in. Milestone only.
- **Payment settles** (level 2): the ticket posts and the NAV line moves; reduced motion: final numbers; sound: a cash-register tick, opt-in.

## Open questions

- How much of the counterfactual ("would this practice have happened anyway?") should a student see?
- Should credits be sellable at any time, or only after verification?
- How should a permanence reversal be taught without feeling punitive?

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

## Core dependencies (out of scope)

- Credit rates, accrual, verification, clawback and expiry are engine authority (`ecosystem-markets.ts`); the UI presents them.
- NAV treatment and payment settlement remain engine finance and market systems (`scoring.ts`, `finance-system.ts`).
- Evidence requirements are engine certification rules; the UI presents the checklist the engine publishes.

## Progress (2026-12-13)

- **Ledger:** Partially supported - status: open.
- **Partial plan:** `_rerun/partials/partial_plan_of_attack-02-weather-water-environment.md`.
- **Delivered since the report:** regime-aware 7-day weather strip; band gauge; field environment board; storage threshold honesty; weather recap. These are area-level wave highlights from the partial plan, not a per-report re-verdict.
- **Still open:**
  - The ecosystem slice hardcodes `settlementQuoteCents: 0` and `evidenceLogged: 0` for every record (`observe-views.ts:1359-1377`) - zeros where the value is unknown, which reads as "worthless" rather than "not available".
  - `EngineSlice` renders at most twelve flattened facts (`market-depth.tsx:594-633`), so a record array becomes a row count and the player never sees acres, status, credits issued or uncertainty.
  - Enrollment is only reachable through the tool index; the curated Market verb list has settle but not enroll or verify (`action-catalog.ts:866-871`).
  - The enrollment form requires `loggedActions` as free-text action names and a `practice` string (`advanced-systems.ts:1928-1945`); nothing in the UI lists valid practices or evidence actions, so the player must read JSON to succeed.
  - Verification failures return `reasons` in the tool result (`advanced-systems.ts:2120-2135`), but the action dialog shows only a generic outcome banner; no persistent card lists the missing evidence.
  - Permanence is invisible until it fires: `ecosystemPendingClawbackCents` (`ecosystem-markets.ts:844-860`) is computed only inside `get_ecosystem_markets`, and expiries (`ecosystem-markets.ts:624-667`) are never announced.
  - No per-record NAV, and no `estimate` label - the total NAV simply includes the credits (`scoring.ts:94-97`).
  - No accrual/payment history, so the player cannot audit what was paid for which acres.
- **Verification:** Wave audit 2026-12-13; no source spot-check in this pass.
