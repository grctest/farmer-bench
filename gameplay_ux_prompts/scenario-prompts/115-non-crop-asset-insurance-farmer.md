# Non-crop asset insurance farmer - gameplay UX prompt

> Adapted from `prompts/scenario-prompts/115-non-crop-asset-insurance-farmer.md`. Focus: the Guided Farm experience of insuring buildings and machinery under a non-crop policy.

## Player fantasy

You protect what you have built. When a storm takes the machine shed, you want to know exactly what the policy covers, what the deductible takes, how much of the loss you carry because you underinsured, and whether your claim was filed in time. The fantasy is being the operator who reads the fine print *before* the disaster - and who can read a claim receipt afterwards without calling anyone.

## Goals

- **Choose coverage**: pick a policy from the catalog with a coverage limit, premium, deductible and coinsurance requirement - never a rate typed by the player.
- **Keep it in force**: see the premium due day, the inspection status, and the moment a policy lapses.
- **Understand a loss**: when a peril damages a real asset, see the damage, the notice deadline and the likely payout.
- **File one honest claim**: a single indemnity with underinsurance applied, itemized line by line.
- **Learn the hard rules**: a lapsed year pays nothing, and a second claim on the same loss is refused.
- **Plan the next year**: premium paid versus indemnity received versus uncovered losses, so coverage is a decision and not a guess.

## Where it appears

- **Guided Farm:** an Insurance card on the Finance desk; an Asset insurance screen with Policy, Assets, Claim and History tabs; an inbox notice when an asset is damaged; a suggestion card ("Premium due in 5 days - renew to keep coverage"); journal lines.
- **Manual:** the insurance tool group with entity pickers for policies and assets - brief here.
- **AI cockpit:** a policy view showing calls, policy state, the claim computation and rejected-call codes - brief here.

## Core loop

1. **Notice** the Insurance card: policy status (active, pending inspection, lapsed), the next premium due day, covered value, deductible, and any open loss.
2. **Choose** one action: buy or renew, adjust coverage, schedule an inspection, file a claim, or read a denial.
3. **Confirm** after a preview of the premium, the deductible, the coinsurance share and the net payout for the loss in front of you.
4. **See** the result: the premium posts, the policy records a due day, the indemnity settles at Night, cash and NAV update.
5. **Plan** next year's coverage against the assets you actually own and the losses you actually carry.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Buy or renew a policy | Finance > Insurance | Asset group, coverage limit, deductible | Posts the premium and records a policy with a unique id and a due day |
| Review coverage | Policy tab | Policy | Shows coverage, deductible, coinsurance requirement, premium and due day |
| Schedule an inspection | Policy > Inspection | Asset or site | Requests the underwriting inspection that gates coverage |
| View covered assets | Assets tab | - | Lists buildings and machinery with value and insured status |
| File a claim | Claim tab | Loss, evidence date | Checks the notice deadline and computes one payout with underinsurance applied |
| Read a denial | Claim tab | - | States lapse, late notice or an uninsured asset, with the next action |
| Sell or retire an asset | Assets tab | Asset | Updates insured value and NAV |
| Compare years | History tab | Two years | Premiums, indemnities and uncovered losses side by side |

- Policy and asset fields are pickers listing the farm's own policies ("Buildings policy - $250,000 limit") and assets ("Machine shed - $40,000 value") with the value beside the name, never a typed id; coverage limit and deductible are bounded numbers with a $ unit chip, a minimum, a maximum from the catalog band and a sensible default from the current policy; the claim evidence date is a date picker defaulted to the recorded loss date, not free text.

## Screens and panels

- **Insurance header (always visible):** policy status, next due day, covered value, deductible, and any open claim.
- **Policy card:** coverage limit, premium, deductible, coinsurance percentage, inspection chip and due date - every number sourced from the catalog or the policy, none editable by hand.
- **Asset list:** each building and machine with its value, whether it is covered, and which policy limit it draws on.
- **Loss card:** the peril, the damaged asset, the damage amount, an estimated payout after deductible and coinsurance, and the notice deadline.
- **Claim receipt:** loss value, deductible, coinsurance share, indemnity and net - each line with its source.
- **History:** premium paid, claims received and uncovered losses by year.
- **Empty state:** "No policy yet. Insure the buildings and machinery you could not afford to replace."

## Feedback and consequences

- **Before commitment:** the premium and due day, the deductible, the coinsurance requirement, and a worked example ("if a $40,000 shed is lost, you pay the $4,000 deductible and 20% of the rest").
- **After commitment:** a premium ledger line, the policy due day, and - after a claim - a Night posting with a receipt and an updated NAV.
- **Warnings:** premium due soon, inspection outstanding, claim notice deadline approaching, underinsurance on a covered asset, and lapse.
- **Never hide:** the underinsurance share, the deductible, the reason for a denial, or whether a payout figure is an estimate rather than a settled indemnity.
- **In-dialog receipt:** the claim dialog ends on a receipt stage - the stamp, loss value, deductible, coinsurance share, indemnity, net, and "will settle tonight" until the Night posting lands - with a "File another" path, rather than closing to a toast.
- **Deal visible before commitment:** buying or renewing shows premium, due day, deductible, coinsurance and the worked loss example with cash before -> after in one block above the confirm button; filing a claim shows the same line order as the eventual receipt so the preview and the settlement can be compared.

## Progression and unlocks

- **New player:** one building insured, one premium - "Insure the machine shed" -> "Read your policy" -> "File your first claim".
- **Mid game:** machinery coverage, a deductible choice, and the inspection step.
- **Later:** claim history, multi-year comparison, and coverage planning across a portfolio of assets.

## Failure and recovery

- "The policy lapsed on day 180. A claim in a lapsed year pays nothing." -> renew; the denial stays visible with a renew action.
- "This claim was filed after the notice deadline. Loss recorded day 96; claim filed day 118; deadline day 110." -> the denial cites both dates and the policy's notice rule.
- "This loss was already claimed." -> open the receipt for the settled claim.
- "The inspection is not complete. Coverage is pending." -> schedule the inspection from the policy card.
- "This asset is not covered under the policy." -> add coverage or accept the loss.
- Every rejection stays in the journal with a plain-language code and the next valid action.

## Workers and automation

- There is no crew for this: the underwriter is a service, and an inspection is an appointment the player schedules.
- The indemnity posts at Night settlement, not instantly: the claim card shows "will settle tonight" until the receipt appears.
- No automation hides the policy: the due date and inspection state are always on the header.

## Accessibility and comfort

- Full keyboard path: Finance desk -> Insurance card -> tabs -> dialog -> confirm; focus is trapped and restored.
- No color-only status: active, pending, lapsed and denied each carry an icon and a word.
- Money always with a currency symbol and tabular figures; the receipt reads as plain text as well as a table.
- The payout preview and the receipt share the same line order, so they can be compared line by line.
- Reduced motion removes the count-up on the indemnity; the final value is always shown.
- 8th-grade copy; "premium", "deductible", "coinsurance" and "indemnity" are explained on first use.
- At 360 px the Policy, Assets, Claim and History tabs stay a single column with the header summary wrapping to labelled rows and no horizontal overflow; every tab and footer action is a 44 px target, and each tab is axe-clean (no serious/critical violations) with the policy card's accessible name matching its visible status word.

## Player mental model and learnability

- **Prerequisites:** insurance trades a certain premium for an uncertain payout; a deductible is the first loss you carry; underinsuring reduces the payout; a policy can lapse.
- **Likely misconception:** "Insured means fully covered." Deductible, coinsurance, limits and exclusions decide the payout - the loss preview must show the gap between the loss and the indemnity.
- **First success:** buying the first policy and seeing the covered value and due day appear on the header.
- **Teaching order:** policy, inspection, loss, claim, then the denial paths (late notice and lapse).
- **Safe practice:** practice mode; a claim is previewed before it is submitted; a policy purchase shows the premium and payout example before confirm.

## Usability risks

- **The payout is assumed to equal the loss** - prevention: the preview shows deductible and coinsurance as separate lines; recovery: the receipt repeats them.
- **A lapse is discovered only at claim time** - prevention: a due-day countdown and an inbox notice before it happens; recovery: renew from the denial card.
- **The inspection is assumed complete** - prevention: a pending chip on the policy and on the claim action; recovery: schedule the inspection.
- **Trust risk: the notice deadline is computed from a typed date instead of the recorded loss date** - prevention: the deadline is always shown from the recorded loss date; recovery: the denial cites both dates and never asks the player to re-enter one.
- **The File claim button is disabled with an invisible reason** - prevention: a greyed button reads "Inspection pending - schedule it first" or "Notice deadline passed day 110" on its face; recovery: the policy card carries the enabling action.
- **The estimated payout is read as the settled indemnity** - prevention: the loss card labels the figure "estimated payout - settles at Night" and the receipt repeats it as settled only after posting; recovery: the history reconciles estimate and posted indemnity.

## Emotional experience and pacing

- **Before:** prudence - the quiet satisfaction of having thought ahead.
- **During:** the sober arithmetic of a loss, made calm by clear lines.
- **After:** relief when the indemnity posts; resolve when the gap is real and understood.
- **Peak and ending:** the claim receipt is the peak; the multi-year history is the ending. Remove surprise - no exclusion or lapse should be discovered for the first time in a denial.

## Juice and feedback moments

- **Policy issued** (level 2): the policy seal stamps once and the due-day chip appears; reduced motion: static seal; sound: one paper sound, opt-in.
- **Claim settles** (level 3): the receipt lines settle in order and the indemnity counts to its final value; reduced motion: final numbers; sound: a low settle tone, opt-in.
- **Lapse warning** (level 1): an amber badge with the days remaining; reduced motion: static badge; sound: one low note, opt-in.
- **Asset damage event** (level 2): a calm amber card naming the asset and the peril; reduced motion: static card; sound: none.

## Open questions

- Should underinsurance be taught with a slider that shows the payout curve, or with a worked example at purchase?
- Is the loss preview or the claim receipt the better surface for teaching coinsurance?
- How much of the policy fine print should be visible at purchase before it becomes noise?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A policy shows coverage, premium, deductible, coinsurance, due day and inspection status.
- [ ] The loss preview itemizes deductible, coinsurance and net payout before a claim is filed.
- [ ] The notice deadline is shown from the recorded loss date, and a late claim is denied with both dates.
- [ ] A lapsed year denies the claim and explains how to renew.
- [ ] A second claim on the same loss is refused and links to the settled receipt.
- [ ] The indemnity appears exactly once in cash and NAV, with a receipt.
- [ ] The history separates premiums, indemnities and uncovered losses.
- [ ] No raw tool name, JSON or policy/asset id appears on a player surface; policy and asset pickers show human names with their values.
- [ ] Coverage limit and deductible are bounded, unit-labelled ($) and defaulted from the current policy; the evidence date is a date picker defaulted to the recorded loss date.
- [ ] The loss preview and the receipt share one line order, and every payout figure is labelled estimate until the Night settlement posts.
- [ ] The claim dialog ends in an in-dialog receipt, and the Asset insurance screen is reachable at 360 px with no horizontal overflow and axe-clean.
- [ ] A test names the behaviour: deductible-plus-coinsurance itemisation in the preview and the receipt, and the late-claim denial citing both dates.

## Core dependencies (out of scope)

- Premium, deductible, coinsurance and payout math are engine authority; the UI never recomputes a rate.
- Peril damage to assets and the Night settlement of an indemnity are engine events.
- The policy catalog and asset values are catalog truth.
- Inspection gating is engine-owned; if no inspection action is exposed, the policy card must show a pending state rather than imply coverage.
