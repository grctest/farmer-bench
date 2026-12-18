# Ecosystem credit integrity - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/55-ecosystem-credit-integrity-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported at the edges, not at the core. There is a curated "Settle ecosystem credits" action whose description is "Sell verified credits" (`src/_astro/src/game/action-catalog.ts:1286-1290`), a `settle_ecosystem_credits` form with a Field and Credit record picker (`src/_astro/src/game/action-fields.ts:933-936`), a land-enterprise projection with enrollments, alerts, published bands and `clawbackPreviews` (`src/_elysia/app/src/protocol.ts:2097-2121`), and program financial rows that group clawbacks (`src/_astro/src/game/program-plan.ts:214-254`, `src/_astro/src/components/game/programs-desk.tsx:128-149`). The server also publishes a land-enterprise recap line with enrollment count, acres and annual payments (`src/_astro/src/game/season-recap.ts:1127-1155`). But the portfolio the prompt centres on does not exist in the client: no enrolled enterprises with accrued vs verified units, no per-acre-year accrual rate, no verification card that checks practice and lists gaps, no permanence banner with a clawback amount, no credit line in NAV labelled as an estimate, and no payment history. The land-enterprise slice is only summarized as an "Easements" count in the office dialog (`src/_astro/src/components/game/office-dialog.tsx:433-447`). There is no `permanence`, `credit` balance or `verification` symbol in the current frontend; the concepts are absent rather than merely misplaced. The player can sell a verified credit but cannot see what made it verified.

## What the prompt asks for

- A portfolio of enrolled enterprises with credit balances by kind, verification status and NAV contribution.
- Enrollment requiring a real recorded practice, with acres, commitment and expected accrual shown.
- Per-acre-year accrual from actual enrolled acres, with rate and payment visible.
- A verification card checking credits against practice, listing gaps with a fix link on failure.
- Permanence: reversal clawback and record expiry with live consequences, not dead helpers.
- NAV line showing credit basis, value and an estimate tag until sale.
- A season recap separating paper credits from verified ones.
- Pickers for enterprise and acres bounded to the eligible parcel, with a commitment term and no raw ids.
- Practice work orders with crew and cost; a verifier appointment that is scheduled, not instant.
- Plain language tooltips for "permanence", "clawback" and "verification"; keyboard-focusable banner.
- Accessibility: labelled credit kinds, word + icon status, tabular units, stacked 360 px cards, 44 px fields, axe clean.

## Current UX support

Legend: yes = dedicated labelled surface; partial = reachable through a generic card, form or log; no = absent from the current client.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Enrolled enterprises and credit kinds | no | no | no | `src/_elysia/app/src/protocol.ts:2109-2121` projects enrollments/bands, but no client desk renders them; `src/_astro/src/components/game/office-dialog.tsx:433-447` shows only a count. |
| Enrolled vs accrued vs verified units | no | no | no | No `credit` balance symbol in `src/_astro/src`; only "Sell verified credits" copy (`action-catalog.ts:1286-1290`). |
| Enrollment with acres, practice, commitment | no | no | no | No enrollment action/form in `action-catalog.ts`; `action-fields.ts:933-936` exposes only sale fields. |
| Expected accrual estimate per acre-year | no | no | no | `season-recap.ts:1127-1155` reports annual payments from enrollments, not accrual rates or estimates. |
| Verification card with gaps and fix link | no | no | no | No `verification` symbol in the client; `src/_astro/src/game/verification-panel.ts:232` explicitly says gate readiness is not published there. |
| Reversal clawback and expiry banner | partial | partial | partial | `program-plan.ts:214-254` groups clawback rows; `programs-desk.tsx:128-149` lists them; `language.ts:527-528` has `CRP_BREACH` copy; no permanence banner. |
| Clawback preview by enrollment | partial | partial | partial | `src/_elysia/app/src/protocol.ts:2097-2098,2121` publishes `clawbackPreviews`; no desk renders them. |
| Credit value in NAV, labelled estimate | no | no | no | `src/_astro/src/components/game/integrity-desk.tsx:1003-1021` shows a NAV residual and says settled deltas are not published; no credit basis/estimate line. |
| Payment history with accrual and price | no | no | no | `programs-desk.tsx` shows program payments, not credit accrual/verification/price lines. |
| Sell or retire verified credits | partial | partial | partial | Curated `eco-credits` action (`action-catalog.ts:1286-1290`) with Field and Credit record pickers (`action-fields.ts:933-936`). |
| Practice work orders and verifier appointment | no | no | no | `src/_astro/src/components/game/work-orders-desk.tsx:222-248` has no credit-practice rows. |
| Named enterprise picker, bounded acres | no | partial | partial | `entity-options.ts:171` can build pickers, but the credit form uses generic "Credit record" label (`action-fields.ts:935`). |
| Season recap paper vs verified | no | no | no | `season-recap.ts:1127-1155` lists enrollment count and payments only. |
| 360 px / 44 px / axe | partial | n/a | n/a | `src/_astro/src/components/ui/button.tsx:21-31` gives h-6 to h-9 controls; no stacked portfolio exists. |

## Gaps

- **No portfolio view at all.** The land-enterprise projection (`protocol.ts:2109-2121`) is reduced to `Office dialog > Easements: N` (`office-dialog.tsx:433-447`) and a recap line (`season-recap.ts:1127-1155`); no desk lists enterprises, practices, acres or balances.
- **"Verified" is an assumption, not a state.** The action says "Sell verified credits" (`action-catalog.ts:1288-1289`) but the UI never shows a verification result or evidence checklist; `verification-panel.ts:232` explicitly says gate readiness is not published there.
- **Accrual is invisible.** `season-recap.ts:1129-1135` sums annual payments from enrollments; no per-acre-year rate, expected units or estimate tag reaches a player.
- **Permanence has no banner.** `protocol.ts:2121` publishes `clawbackPreviews` and `program-plan.ts:230` groups clawback rows, but no persistent, focusable banner names the reversal amount and cause.
- **NAV is not honest about credit basis.** `integrity-desk.tsx:1003-1021` reconciles a residual and says settled deltas are not published; it cannot carry "credits are an estimate until sale".
- **No enrollment verb.** `action-catalog.ts` has no enroll action, so the prompt's deliberate commitment dialog has no entry point.
- **No verifier appointment.** No scheduled verification work item exists in `work-orders-desk.tsx:222-248`.
- **Raw ids remain possible.** The sale form's "Credit record" is a generic label (`action-fields.ts:935`), and the office/land desks print ids in `font-mono` (`src/_astro/src/components/game/land-desk.tsx:330`).

## Proposed UX

- **Build the portfolio inside the Programs desk, not a new desk.** Add a `Stewardship credits` tab to `src/_astro/src/components/game/programs-desk.tsx` using the already-projected land-enterprise slice (`protocol.ts:2109-2121`). Each row: enterprise, practice, acres, credit kind, accrued units, verified units, status chip and NAV value. Enrolled / verified / estimated units are visually distinct (word + icon + number).
- **Enrollment dialog.** Reuse `manage_storage`-style schema-driven forms via the action dialog (`src/_astro/src/components/game/action-dialog.tsx:115,477-524`): an enterprise picker (with acres and practice status), acres bounded to the eligible parcel and defaulted to it, a labelled commitment term, expected annual units tagged `estimate`, and the permanence terms in plain words. Review shows all of that before Enroll; Confirm ends in an in-dialog receipt with parcel, practice, acres, expected units, commitment and next verification date (`action-dialog.tsx:1043-1129`).
- **Verification card.** Beside the portfolio, show what is checked, the evidence on file, the result and a gap list with a fix link. When Verify is disabled, write the reason next to it ("no practice record for 2024"), not as an inert button. A failed check names the missing evidence and the re-verify path.
- **Permanence banner.** A persistent, keyboard-focusable landmark: "A reversal on this parcel would claw back 120 credits and expire the 2024 record" with amount, cause and the ledger link. Reuse `NotPublished` (`src/_astro/src/components/common/game-ui.tsx:209-219`) when no preview is published.
- **NAV and payments.** Add a credit line to the NAV view with basis and an `estimate until sale` tag; a payment ticket lists accrual, verified share, price, payment and fees (`program-plan.ts:214-254` already groups the rows).
- **Work orders and recap.** Practice work (buffer, fencing, habitat) appears in `work-orders-desk.tsx:222-248` with crew, cost and completion date; the verifier is a scheduled appointment. `season-recap.ts:1127-1155` gains a paper-vs-verified credit split.
- **Empty state:** "No enrolled land. Stewardship practices on real acres generate credits - enroll a parcel to begin."

## Data and server needs

- Project into the client: enrolled enterprises with practice/acres/commitment, `accruedUnits`, `verifiedUnits`, credit kind, verification status and gaps (`src/_elysia/app/src/sessions/observation.ts` already owns the land-enterprise slice — find it via `protocol.ts:2109-2121`).
- Publish `expectedAnnualUnits` with a band and `basis: estimate`, `clawbackPreviewCents` per enrollment and `expiryDate`; the preview pipeline (`src/_elysia/app/src/sessions/preview-details.ts:20-64`) already bounds details and redacts seed keys.
- Publish a `verificationCheck` result with evidence checklist and fix link; never let a client-side "has practice record" guess decide eligibility.
- Publish a credit NAV line with basis and `estimate` flag, and a payment ticket with accrual/verified-share/price/fees.
- Give the sale form named pickers from `src/_astro/src/game/entity-options.ts:171` instead of a generic "Credit record" label (`action-fields.ts:935`).
- Keep autonomy and evidence honesty: any advisory credit value stays tagged estimate and never enters the official score.

## Accessibility

- Keyboard path: Programs desk → Stewardship credits → portfolio row → Enroll/Verify → dialog → receipt; focus the first field and restore on close (`action-dialog.tsx:282-285`).
- Credit kinds are labelled words, not colour codes; status is word + icon; the permanence banner is a focusable landmark with a numeric name ("clawback 120 credits").
- Units, acres and money use tabular figures; every number is bounded and unit-labelled; values not published use `NotPublished` (`game-ui.tsx:209-219`).
- Reduced motion: NAV line updates in place; the check list appears settled; animation is disabled by `prefers-reduced-motion` (`src/_astro/src/styles/global.css:216-218,263-264`).
- 360 px: portfolio rows stack as cards with labelled units; dialog fields are ≥44 px — current buttons are h-6/h-9 (`src/_astro/src/components/ui/button.tsx:21-31`).
- Axe serious/critical clean on the program desk and dialog; accessible names contain the visible status words.
- Plain copy: add Permanence, Verification and Clawback to the glossary — Clawback exists (`src/_astro/src/game/glossary.ts:722-723`) but the other two do not.

## Player mental model and learnability

- **Prerequisites:** some practices store carbon or protect water; someone pays for that; payment depends on proof.
- **Likely misconception:** "Enrolling is the same as earning." The portfolio separates enrolled, accrued and verified units.
- **First success:** enrolling a parcel and seeing the first accrual line with an `estimate` tag.
- **Teaching order:** portfolio → enroll → accrual → verify → payment → permanence.
- **Safe practice:** Practice mode; enrollment is reversible before first verification and the permanence banner explains the rule up front.

## Usability risks

- **Paper enrollment assumed to pay** - prevention: show enrolled vs verified side by side; recovery: verification card lists gaps. Today neither exists.
- **NAV read as cash** - prevention: label basis and estimate; recovery: payment ticket shows realized value. `integrity-desk.tsx:1003-1021` has no credit line today.
- **Clawback feels like a bug** - prevention: permanence banner explains cause and amount; recovery: ledger shows the event (`programs-desk.tsx:128-149`).
- **Trust risk: a note marker deciding settlement** - prevention: surface the evidence checklist; recovery: verification result names what counted (`verification-panel.ts:232` says readiness is not published there).
- **Expected units read as a payment** - prevention: `estimate` tag and "expected" word on the review; recovery: payment ticket shows verified units and realized price.
- **Verify disabled with no reason** - prevention: "no practice record for 2024" beside the button and a fix link; recovery: the fix stays on the card.

## Emotional experience and pacing

- **Before:** quiet idealism about stewardship, tempered by the permanence banner.
- **During:** careful bookkeeping as practices are matched to evidence; the dialog stays calm (level 1).
- **After:** satisfaction at verified credits, or resolve to fix the record.
- **Peak and ending:** the peak is a verification pass; the ending is the season's NAV with credits labelled. Remove the sense of a free-money button.
- Keep advisory credit numbers at level 0-1; no celebration until a verified settlement is real (`src/_astro/src/game/juice.ts:7-16`).

## Juice and feedback moments

- **First accrual posts** (level 2): units tick into the ledger with acres named; reduced motion: final units; sound: soft ledger tick, opt-in.
- **Verification passes** (level 3, earned): status chip turns verified and evidence checks off; reduced motion: static list; sound: one clean chime, opt-in.
- **Payment settles** (level 2): ticket posts and NAV line moves; reduced motion: final numbers; sound: cash-register click, opt-in.
- A clawback is level 0-1 with plain copy; never a celebratory or punitive flourish.

## Open questions

- How much of the counterfactual ("would this have happened anyway?") should a student see when no engine projection exists?
- Should credits be sellable at any time, or only after verification — the current "Sell verified credits" copy implies only after (`action-catalog.ts:1288-1289`).
- How should a permanence reversal be taught without feeling punitive, given the engine already models clawbacks (`protocol.ts:2121`)?
- Can an estimate-tagged credit NAV line stay legible in a residual-focused integrity desk (`integrity-desk.tsx:1003-1021`)?

## Acceptance criteria

- [ ] A student completes the core task without JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The portfolio shows enrolled enterprises, accrued and verified units, status and NAV.
- [ ] Enrollment requires a recorded practice and shows commitment and permanence terms.
- [ ] Verification compares credits to practice and lists gaps when it fails.
- [ ] A permanence reversal or expiry produces a visible clawback with a cause.
- [ ] NAV labels the credit value an estimate until sale.
- [ ] Unpublished credit values show `NotPublished`, never zero or invented units.
- [ ] No raw enterprise or credit id appears; the enterprise is a picker and acres are bounded to the parcel with a default.
- [ ] Enrolled, verified and estimated units are visually distinct everywhere.
- [ ] Enrollment ends in a receipt with commitment and next verification date; a reversal names its cause.
- [ ] At 360 px the portfolio stacks without overflow, fields are 44 px and axe is serious/critical clean.
- [ ] A test names the "enrolled is not verified" case and asserts the gaps list renders.

## Core dependencies (out of scope)

- Credit rates, accrual, verification, clawback and expiry are engine authority; the UI reads them from the land-enterprise and program projections.
- NAV treatment and payment settlement remain engine finance and market systems.
- Evidence requirements are engine certification rules; the UI presents the checklist, it does not decide eligibility.
- The `settle_ecosystem_credits` tool contract and its redaction (`preview-details.ts:8,30`) stay on the server; no client-side credit value is recomputed.
