# Non-crop asset insurance farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/115-non-crop-asset-insurance-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the engine has a complete non-crop policy model with premiums, coinsurance, notice windows, lapses and renewals, and the Finance desk has a generic policy table, a policy drawer and a Guided claim wizard, but no non-crop policy ever reaches those surfaces, so a player cannot buy, renew, inspect or claim one from a screen; only the generic action form and the renewal deadline are reachable.

## What the prompt asks for

- Choose coverage from a catalog policy with a coverage limit, premium, deductible and coinsurance requirement - never a rate typed by the player.
- Keep it in force: the premium due day, inspection status, and the moment a policy lapses.
- Understand a loss: when a peril damages a real asset, see the damage, the notice deadline and the likely payout.
- File one honest claim: a single indemnity with underinsurance applied, itemized line by line.
- Learn the hard rules: a lapsed year pays nothing, and a second claim on the same loss is refused.
- Plan the next year: premium paid versus indemnity received versus uncovered losses, so coverage is a decision and not a guess.
- A Policy / Assets / Claim / History screen, a loss card, a claim receipt, warnings, an empty state, a full keyboard path, non-colour status, units, a text receipt, reduced motion and first-use explanations of premium, deductible, coinsurance and indemnity.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Insurance card with status, due day, covered value, deductible, open loss | partial | partial | partial | `finance-desk.tsx:480-512` header chips and nearest deadline, `1020-1045` Obligations; no non-crop policy status, covered value or open-loss card |
| Policy card with catalog-sourced terms | partial | partial | partial | `finance-desk.tsx:1314-1421` policies table and `1397-1420` drawer; `finance-plan.ts:480-560` reads coverage, premium, deductible, expiry, claim status; no coinsurance, inspection or non-crop policy |
| Asset list with value and insured status | no | partial | no | Machines carry resale values in `equipment-desk.tsx:308-333`; structures exist as records; nothing joins an asset to a policy limit |
| Loss card with damage, notice deadline and likely payout | no | partial | no | `insurance-claim-wizard.tsx` is a prefill form; `insurance-plan.ts:154-221` builds coverage/deductible/premium lines and an indemnity estimate, but no loss card |
| Claim receipt itemized, underinsurance applied | partial | partial | partial | `action-dialog.tsx:264-303` renders a settlement ticket and ledger from preview details; the claim preview shows no coinsurance share or notice computation |
| Buy or renew a non-crop policy | no | partial | no | `enroll_non_crop_policy` and `renew_non_crop_policy` are specialist tools (`insurance.ts:1270`, `1405`); the catalog only has crop `enroll-insurance` (`action-catalog.ts:922-927`) |
| Premium due day and lapse warning | partial | partial | no | The renewal deadline is emitted as `insurance_non_crop_renewal` (`observe-alerts.ts:733-778`) and listed in Obligations; no countdown chip or lapse banner |
| Denial with reason and renew action | partial | partial | no | `OutcomeBanner` explains the code and offers the enabling tool (`outcome-banner.tsx:179-237`); no denial card that keeps the policy visible with a renew button |
| Second claim on the same loss refused with receipt link | no | no | no | `alreadySettled` and `settledKey` are returned by the engine (`insurance.ts:1113-1260`) but no UI compares them or links the receipt |
| Underwriting inspection | no | partial | no | `underwriterInspection`, `nonCropInspectionKey`, `inspectNonCropPolicy` exist (`non-crop-insurance.ts:264-333`); no action or pending chip is exposed |
| History: premiums, indemnities, uncovered losses by year | no | no | no | No multi-year component; the season recap is score and money only (`season-recap.tsx:86-152`) |
| Empty state "Insure the buildings and machinery you could not afford to replace" | no | no | no | No non-crop surface exists to host it |

Legend: yes = surfaced and usable; partial = exists but incomplete, buried or read-only; no = absent.

## Gaps

- Non-crop policies are stored as encoded strings in `programsState.applications` (`non-crop-insurance.ts:354-360`); `collectEntityRecords` walks objects, so an encoded policy never becomes an entity record and never reaches `policyRows` or `policyChoices` (`records.ts:178-232`, `finance-plan.ts:480-509`, `insurance-plan.ts:67-83`).
- The Guided claim wizard therefore lists only policy-like records that happen to exist; a player who just bought non-crop coverage cannot select it.
- The engine publishes the whole claim computation - premium, payout, notice met, recorded loss day, active/lapsed, loss, carried, required, deductible, coinsurance share, already settled - and the wizard shows none of it (`insurance.ts:1113-1260`).
- Coinsurance is a first-class rule (80% requirement, `non-crop-insurance.ts:60-90`) and is never shown as a number or a sentence before the claim.
- The notice deadline is computed from the recorded loss day, not a caller date, but the UI has no loss card and no deadline line; the player learns the rule only from a denial.
- `enroll_non_crop_policy` takes a real asset id, a sum insured, a deductible and a renewal day; there is no asset picker, no comparison of catalog options, and no worked example ("if a $40,000 shed is lost...").
- No asset insurance screen exists in `office-dialog.tsx:191-215`; the Policies table is buried at the bottom of the Money desk.
- No lapse banner, no due-day countdown, no inspection chip, no history tab, and no year comparison.
- The empty state, loss card and claim receipt have no component to live in.

## Proposed UX

- **Insurance card (Finance desk):** a header row with the policy status as word and icon (Active, Pending inspection, Lapsed), the next premium due day with a countdown, covered value, deductible, and an open-loss count. A button opens the Asset insurance screen; the card itself shows one line of the most urgent item.
- **Asset insurance screen:** four tabs - Policy, Assets, Claim, History - with the policy header always visible above them.
- **Policy tab:** coverage limit, premium, deductible, coinsurance percentage, inspection chip and due date, each labelled with its source (catalog or policy) and none editable. "Buy coverage" and "Renew" open a comparison of catalog options with premium, deductible and a worked payout example before confirm.
- **Assets tab:** one row per building and machine with its value, whether it is covered, and which policy limit it draws on; a sell or retire action updates insured value and NAV.
- **Claim tab:** a loss card per open loss - peril, damaged asset, damage amount, estimated payout after deductible and coinsurance, and the notice deadline with its source day. Filing opens a preview with the same line order as the eventual receipt: loss, deductible, coinsurance share, indemnity, net.
- **Claim receipt:** each line with its source; the settled indemnity is marked settled and the estimate is marked estimate; a second claim on the same loss is refused with a link to this receipt.
- **History tab:** premium paid, claims received and uncovered losses by year, with a table and a one-sentence lesson.
- **Primary flow:** notice the damaged asset -> read the loss card -> check the notice deadline -> preview the payout -> file once -> read the receipt when it settles at Night -> compare the year.
- **Empty state:** "No policy yet. Insure the buildings and machinery you could not afford to replace."

## Data and server needs

- Decode non-crop policies, re-enrolments and settled claim keys into a typed `NonCropPolicyView` on `desks.finance` (or a dedicated `desks.insurance`): policy id, asset id and class, sum insured, rate, premium, deductible, carried, required, coinsurance pct, renewal day, active/lapsed, claim count, next premium, and open losses with recorded loss day and notice deadline.
- Reuse `get_non_crop_insurance` as the single claim computation; the preview and receipt must display its fields, never recompute them, and must echo `ignoredArgs` (lossCents hint, lossDay, reportedDay).
- Project insured assets from machines and structures with their catalog values, and expose the inspection state and key.
- Link a settled claim to one receipt key so the same indemnity cannot appear twice.
- Add the renewal deadline to a due-day chip and a lapse banner flag; the deadline already exists (`observe-alerts.ts:733-778`).
- Map `enroll_non_crop_policy` and `renew_non_crop_policy` into the Guided catalog with asset pickers and safe defaults.

## Accessibility

- Keyboard path: Finance desk -> Insurance card -> tabs -> dialog -> confirm; the action dialog traps focus (`action-dialog.tsx:64`) and restores it on close.
- Status is never colour-only: Active, Pending, Lapsed and Denied each carry an icon and a word.
- Money always has a currency symbol and tabular figures; the receipt reads as plain text as well as a table.
- The payout preview and the receipt share the same line order so they can be compared line by line.
- Reduced motion removes the indemnity count-up; the final value is always shown.
- 8th-grade copy; premium, deductible, coinsurance and indemnity are glossary terms on first use (`glossary.ts:254-280`).

## Player mental model and learnability

- **Prerequisites:** insurance trades a certain premium for an uncertain payout; a deductible is the first loss you carry; underinsuring reduces the payout; a policy can lapse.
- **Likely misconception:** "Insured means fully covered." The loss preview must show the gap between the loss and the indemnity as separate deductible and coinsurance lines.
- **First success:** buying the first policy and seeing the covered value and due day appear on the header.
- **Teaching order:** policy -> inspection -> loss -> claim -> the denial paths (late notice and lapse).
- **Safe practice:** practice mode; a claim is previewed before submission; a purchase shows premium and payout example before confirm.

## Usability risks

- **The payout is assumed to equal the loss** - prevention: the preview shows deductible and coinsurance as separate lines with the net; recovery: the receipt repeats them in the same order.
- **A lapse is discovered only at claim time** - prevention: a due-day countdown and an inbox notice before it happens; recovery: renew from the denial card.
- **The inspection is assumed complete** - prevention: a pending chip on the policy and on the claim action; recovery: schedule the inspection from the card.
- **Trust risk - the notice deadline is computed from a typed date** - prevention: the deadline is always shown from the recorded loss date, and caller dates are echoed as ignored; recovery: the denial cites both dates and never asks the player to re-enter one.

## Emotional experience and pacing

- **Before:** prudence - the quiet satisfaction of having thought ahead.
- **During:** the sober arithmetic of a loss, made calm by clear lines.
- **After:** relief when the indemnity posts; resolve when the gap is real and understood.
- **Peak and ending:** the claim receipt is the peak; the multi-year history is the ending. Remove surprise - no exclusion or lapse should be discovered for the first time in a denial.

## Juice and feedback moments

- **Policy issued** (level 2): the policy seal stamps once and the due-day chip appears; reduced motion: static seal; sound: one paper sound, opt-in.
- **Claim settles** (level 3): the receipt lines settle in order and the indemnity counts to its final value; reduced motion: final numbers; sound: a low settle tone, opt-in.
- **Lapse warning** (level 1): an amber badge with days remaining; reduced motion: static badge; sound: one low note, opt-in.
- **Asset damage event** (level 2): a calm amber card naming the asset and the peril; reduced motion: static card; sound: none.

## Open questions

- Should underinsurance be taught with a slider that shows the payout curve, or with a worked example at purchase?
- Is the loss preview or the claim receipt the better surface for teaching coinsurance?
- How much of the policy fine print should be visible at purchase before it becomes noise?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A non-crop policy is visible and selectable with coverage, premium, deductible, coinsurance, due day and inspection status.
- [ ] The loss preview itemizes deductible, coinsurance and net payout before a claim is filed.
- [ ] The notice deadline is shown from the recorded loss date, and a late claim is denied with both dates.
- [ ] A lapsed year denies the claim and explains how to renew.
- [ ] A second claim on the same loss is refused and links to the settled receipt.
- [ ] The indemnity appears exactly once in cash and NAV, with a receipt.
- [ ] The history separates premiums, indemnities and uncovered losses.

## Core dependencies (out of scope)

- Premium, deductible, coinsurance and payout math are engine authority (`non-crop-insurance.ts:17-150`); the UI never recomputes a rate.
- Peril damage to assets and the Night settlement of an indemnity are engine events.
- The policy catalog and asset values are catalog truth.
- Inspection gating is engine-owned; if no inspection action is exposed, the policy card must show a pending state rather than imply coverage.

## Progress (2026-12-13)

- **Ledger:** Partially supported - open (`gameplay_ux_reports/LEDGER.json`).
- **Delivered since the report** (from `gameplay_ux_reports/_rerun/partials/partial_plan_of_attack-15-scenario-personas-business.md`): desk KPI chrome; inbox receipt with state hash/NAV/entity refs.
- **Still open:**
  - Non-crop policies are stored as encoded strings in `programsState.applications` (`non-crop-insurance.ts:354-360`); `collectEntityRecords` walks objects, so an encoded policy never becomes an entity record and never reaches `policyRows` or `policyChoices` (`records.ts:178-232`, `finance-plan.ts:480-509`, `insurance-plan.ts:67-83`).
  - The Guided claim wizard therefore lists only policy-like records that happen to exist; a player who just bought non-crop coverage cannot select it.
  - The engine publishes the whole claim computation - premium, payout, notice met, recorded loss day, active/lapsed, loss, carried, required, deductible, coinsurance share, already settled - and the wizard shows none of it (`insurance.ts:1113-1260`).
  - Coinsurance is a first-class rule (80% requirement, `non-crop-insurance.ts:60-90`) and is never shown as a number or a sentence before the claim.
  - The notice deadline is computed from the recorded loss day, not a caller date, but the UI has no loss card and no deadline line; the player learns the rule only from a denial.
  - `enroll_non_crop_policy` takes a real asset id, a sum insured, a deductible and a renewal day; there is no asset picker, no comparison of catalog options, and no worked example ("if a $40,000 shed is lost...").
  - No asset insurance screen exists in `office-dialog.tsx:191-215`; the Policies table is buried at the bottom of the Money desk.
  - No lapse banner, no due-day countdown, no inspection chip, no history tab, and no year comparison.
  - The empty state, loss card and claim receipt have no component to live in. - likely addressed - verify
- **Verification:** wave audit only; this doc was not re-checked against source in this pass.
