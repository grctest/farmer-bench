# Fence - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/infra-05-fence.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - a failed fence really raises realized theft loss and a downed paddock fence really refuses a rotation, but these are two disconnected fence models and the dashboard shows neither as a fence: there is no fence card, served-pasture list, repair preview or theft breakdown.

## What the prompt asks for

- Make fence condition and the 140-day inspection rhythm visible, with a clear failed state.
- Connect a failed fence to real consequences: pasture assignment refused, animals exposed, theft loss up.
- Make repair a work order with crew, materials and time, and show containment restored.
- Let a student weigh fencing cost against a breakout or a theft.
- Keep NAV and storm damage consistent with the rest of infrastructure.
- Guided Farm: fence rows in `Livestock and security` with condition and due day, a pinned banner (`Pasture 2 cannot be assigned - north fence failed`), and the inspection on the `Deadline wall`.
- Manual: `More tools` > `Infrastructure`, inspect/repair/construct, and a service panel listing pastures and animal groups.
- AI cockpit: a `Boundary watchlist` with condition, due day, exposure and the model's calls.
- Screens: fence card with a theft-exposure chip, pasture assignment sheet with a `Fix fence` link, repair sheet, breakout receipt, theft receipt with deterrence breakdown, Records > Infrastructure and an empty state.
- Feedback: what reopens before repair; refusal names the fence; one cost line; no invisible loss.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Fence condition, failed state and due day visible | no | partial | no | the fence asset is projected as `{id, kind, conditionPct, dueDay, failed}` (`observe-views.ts:2288-2296`) but the Drainage card filters it out (`water-desk.tsx:369-373`); it surfaces only as a generic record (`records-dialog.tsx:79-108`) |
| 140-day inspection rhythm | no | no | no | `infrastructureDueDay('fence')` is engine-only (`infrastructure-service.ts:57-58`); no countdown or deadline reaches the UI |
| Failed fence raises theft exposure | partial | partial | no | `THEFT_UPLIFT_BY_ASSET` fence 0.35 (`farm-security.ts:76-78`) multiplies the theft path (`farm-security.ts:86-95`, `transfers-night.ts:211`) and emits one alert (`farm-security.ts:580-593`) |
| Pasture assignment refused by a failed fence | no | partial | no | a paddock whose `fenceOk` is false refuses rotation (`grazing.ts:463-467`) and moves (`housing.ts:128-131`, `housing.ts:691-693`), but `fenceOk` is housing state, not the infrastructure fence asset (`housing.ts:540-620`) |
| Refusal banner names the fence and offers a fix | no | no | no | the refusal is a tool result message (`grazing.ts:463-467`); no banner component exists |
| Served pastures and herds list | no | no | no | no projection links a fence asset to pastures or herds |
| `Inspect` / `Repair` / `Construct` actions | no | no | no | no fence action exists in `action-catalog.ts`; the paddock repair is a `housing` tool arg (`housing.ts:550-615`) |
| Repair preview (pastures reopened, cost, days) | no | no | no | no fence-specific preview exists |
| Theft receipt with deterrence breakdown | no | no | no | the ledger memo is `Theft loss: <event id>` (`transfers-night.ts:195`); the factor is applied but not itemized (`transfers-night.ts:205-216`) |
| Breakout receipt and recovery path | no | no | no | no breakout record is projected or rendered |
| NAV and storm receipt | no | no | no | NAV write-down is folded into scoring (`scoring-nav-helpers.ts:35-48`); the storm receipt is generic inbox text |
| Boundary watchlist and model calls | no | no | partial | the AI cockpit is a job log/timeline (`AIScreen.tsx:167-213`); no boundary panel exists |

Legend: yes = the mode has a working surface today; partial = reachable but missing the decision-critical piece; no = absent.

## Gaps

- There is no fence surface: the Water & Energy tab never lists fence assets because the Drainage card's kind filter excludes them (`water-desk.tsx:369-373`) and the record list only matches record kinds, while assets project as kind `asset` (`records.ts:78-83`).
- Two fences disagree: the paddock `fenceOk` flag (`housing.ts:128-131`) is repaired by a housing tool for a flat cost (`housing.ts:550-615`), while the infrastructure `fence` asset (`infrastructure-assets.ts:161-178`) drives theft exposure (`farm-security.ts:76-78`). A student repairing one sees no change in the other.
- No theft receipt explains the loss: `theftNight` multiplies by `theftDeterrenceFactor` (`transfers-night.ts:205-216`) but posts a bare memo, so the fence's contribution is invisible.
- `securityStatusView` already returns `theftDeterrenceFactor`, `theftExposureFactor` and `failedPerimeterAssetIds` (`farm-security.ts:504-557`), but nothing in the dashboard calls `get_security_status`.
- No pasture assignment sheet, shed/rotate flow or herd-to-pasture control exists in `src/_astro` (grep for `paddock` finds only field desk filters).
- No fence deadline, no low-condition warning, and no storm warning tied to boundary assets.
- No `Fix fence` link from any refusal to a repair; the refusal text lives only in the tool result.
- `explainCode` has no `FENCE_DOWN`, `INSUFFICIENT_FUNDS` gap copy, or `INFRASTRUCTURE_FAILED_FENCE` entry (`language.ts:3-30`), and `GLOSSARY` has no `fence`, `pasture`, `deterrence` or `theft exposure` term (`glossary.ts:18-430`).
- Empty states do not teach containment: the Water desk has no fence section at all (`water-desk.tsx:1143-1214`).

## Proposed UX

- **Buildings & works > Livestock and security (Guided Farm):** `Fence F-3` row with a condition bar, `Condition 48%`, `Inspect in 6 days` or `Overdue 9 d`, `Serves: Pasture 2, Herd 4`, and a theft-exposure chip.
- **Fence card:** id, condition, due day and countdown, status word, served pastures and herds, last inspected, exposure chip, and `Inspect` / `Repair` / `Schedule patrol` buttons.
- **Pasture assignment sheet:** pasture, herd, capacity, fence status (`ok`, `down`, `inspection due`) and a `Fix fence` link that opens the exact repair sheet.
- **Repair sheet (preview):** crew, materials, days, cost, condition after, and `Restores: Pasture 2, Herd 4`; a `Queue` option when no crew is free.
- **Theft receipt:** loss amount, cash account and cap, then one line per factor - controls, patrol recency, perimeter exposure, camera - with the fence's share highlighted and the starting severity loss shown before the multiplier.
- **Breakout receipt:** what got out, where, the cost, and the recovery checklist (repair, round up, reassign, check predation); tone is a lesson, not a scolding.
- **Records > Infrastructure:** a real table of boundary assets with id, kind, condition, due day, served entities and last event, replacing the generic record dump for these ids.
- **Empty state:** "No fences yet. Fences keep animals in and predators and thieves out. Add one from the Shop."
- **Primary flow:** move a herd -> `Assignment refused - Fence F-3 is down` -> `Fix fence` -> fence card shows condition and served pasture -> `Repair` previews cost, days and restored pasture -> confirm -> containment restored -> retry assignment succeeds -> theft-exposure chip improves -> receipt posts once.
- **Manual:** a boundary table with `Inspect`, `Repair`, `Construct`, `Patrol` and `Assign pasture`, each prefilled from the selected fence.
- **AI cockpit:** a Boundary watchlist with fence id, condition, due day, exposure factor, failed perimeter ids, the model's calls and the containment result after repair - read-only and quiet.

## Data and server needs

- Render a boundary section from `desks.infrastructure.assetWatch` (`observe-views.ts:2079-2231`); fence rows already share the `gate` watch kind with `theft` affect (`observe-views.ts:1954`, `observe-views.ts:1981`).
- Add `theftExposureFactor`, `theftDeterrenceFactor` and `failedPerimeterAssetIds` from `get_security_status` (`farm-security.ts:504-557`) to the observation slice so the chip and breakdown are real.
- Persist the deterrence inputs on the theft ledger line (severity loss, each multiplier, cap) instead of the bare memo (`transfers-night.ts:195-216`).
- Link paddock `fenceOk` to the serving fence asset, or expose both states side by side with one repair authority (`housing.ts:128-131`).
- Project served pastures/herds per fence asset (field or paddock ids) and the NAV delta on failure/repair (`scoring-nav-helpers.ts:35-48`).
- Push fence due days and storm exposure into the deadline list with `enablingTool` (`observe-alerts.ts:860-900`).
- Add catalog actions `fence-inspect`, `fence-repair`, `fence-construct`, `fence-patrol` and `assign-pasture` with prefillable property keys.

## Accessibility

- Condition is a number plus a word, and the exposure chip carries text (`High exposure`) rather than only red.
- The refusal banner is announced politely and is keyboard reachable; `Fix fence` receives focus.
- Pasture and herd lists are text lists, not chips alone; the theft breakdown is a real definition list.
- Money, condition and days carry units and separators; the refusal is a plain sentence, not `FENCE_DOWN`.
- Reduced motion keeps the condition-bar and chip updates instant and readable.

## Player mental model and learnability

- **Prerequisites:** the student knows a pasture is assigned to a herd and that animals can break out or be stolen.
- **Likely misconception:** a fence that looks intact is secure. Condition and the 140-day clock decide, so the card must show condition, due day and last inspected together.
- **First success:** repair a fence and watch the pasture become assignable and the theft-exposure chip step down.
- **Teaching order:** pasture refusal, condition and inspection clock, repair work order, storm damage, then the theft receipt.
- **Safe practice:** a starter pasture whose fence can fail without losing animals teaches the repair loop before a real breakout.

## Usability risks

- **Ignoring the overdue inspection until a pasture is refused** - prevention: the deadline wall carries it and the row shows the due day; recovery: the refusal links straight to the repair sheet.
- **Repairing the wrong fence or the wrong model** - prevention: the card names the pastures and herds it serves and distinguishes the paddock fence from the boundary asset; recovery: the preview lists `Restores: Pasture 2, Herd 4`.
- **Reading a theft loss as a bare number** - prevention: the receipt itemizes each deterrence factor; recovery: the receipt can be reopened from Records > Infrastructure and the ledger.
- **Trust risk: exposure rising silently at night** - prevention: a failed boundary asset alert names the ids (`farm-security.ts:580-593`); recovery: one `Repair` action restores the factor.

## Emotional experience and pacing

- **Before:** quiet stewardship - the boundary is yours to ride and check.
- **During:** focused tension when a storm or overdue chip threatens the herd, with repair cost in view.
- **After:** relief when containment is restored and the pasture assigns again; honesty, not blame, if a breakout happened.
- **Peak and ending:** the repair completing and the herd moving back in is the peak; the theft or breakout receipt is the ending, and it must read as a lesson.

## Juice and feedback moments

- **Pasture assignment refused** (level 1): the banner pins with the fence id and `Fix fence`; reduced motion: same banner, no slide; sound: none.
- **Repair completes** (level 2): the condition bar refills and the exposure chip steps down; reduced motion: instant values; sound: a soft hammer thunk, opt-in.
- **Breakout receipt** (level 3, milestone): animals appear back in the pasture and the cost line settles; reduced motion: final values with a highlight; sound: none.
- **Theft receipt** (level 2): the fence's contribution highlights within the breakdown; reduced motion: static highlight; sound: none.

## Open questions

- Does a failed fence stop every pasture assignment, or only the pastures it serves?
- Would a student understand theft exposure better as a percentage or as an expected dollar loss per week?
- Should the breakout receipt lead with the cost or the recovery steps?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every irreversible or expensive action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] A student can explain how a failed fence affects animals and theft risk.
- [ ] A pasture refusal names the fence and offers a fix.
- [ ] Repair visibly restores containment and improves exposure.
- [ ] The 140-day inspection clock and condition are visible.
- [ ] NAV reflects condition once and recovers on repair.
- [ ] A rejected action changes nothing.

## Core dependencies (out of scope)

- Pasture-assignment refusal and theft uplift from fence condition are engine-owned (`grazing.ts:463-467`, `farm-security.ts:76-95`).
- The asset list must be visible in the observation projection (`observe-views.ts:2288-2296`).
- Breakout and predation outcomes need engine state and a recovery path (`predation.ts:88-120`).
- Storm damage and NAV pricing come from one authority (`scoring-nav-helpers.ts:35-48`).
- The 140-day clock and inspection risk are engine rules (`infrastructure-service.ts:57-58`).

## Progress (2026-12-13)

- **Ledger:** Partially supported · in-progress (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-09-automation-infrastructure-energy.md`):
  - No delivered highlight clearly matches this report's surfaces. Area wave delivered: power & backup card, automation asset cards, nightly log, infrastructure watch, energy site card, rule-bound state.
- **Still open** (this report's own Gaps):
  - There is no fence surface: the Water & Energy tab never lists fence assets because the Drainage card's kind filter excludes them (`water-desk.tsx:369-373`) and the record list only matches record kinds, while assets project as kind `asset` (`records.ts:78-83`). - still open
  - Two fences disagree: the paddock `fenceOk` flag (`housing.ts:128-131`) is repaired by a housing tool for a flat cost (`housing.ts:550-615`), while the infrastructure `fence` asset (`infrastructure-assets.ts:161-178`) drives theft exposure (`farm-security.ts:76-78`). A student repairing one sees no change in the other. - still open
  - No theft receipt explains the loss: `theftNight` multiplies by `theftDeterrenceFactor` (`transfers-night.ts:205-216`) but posts a bare memo, so the fence's contribution is invisible. - still open
  - `securityStatusView` already returns `theftDeterrenceFactor`, `theftExposureFactor` and `failedPerimeterAssetIds` (`farm-security.ts:504-557`), but nothing in the dashboard calls `get_security_status`. - still open
  - No pasture assignment sheet, shed/rotate flow or herd-to-pasture control exists in `src/_astro` (grep for `paddock` finds only field desk filters). - still open
  - No fence deadline, no low-condition warning, and no storm warning tied to boundary assets. - still open
  - No `Fix fence` link from any refusal to a repair; the refusal text lives only in the tool result. - still open
  - `explainCode` has no `FENCE_DOWN`, `INSUFFICIENT_FUNDS` gap copy, or `INFRASTRUCTURE_FAILED_FENCE` entry (`language.ts:3-30`), and `GLOSSARY` has no `fence`, `pasture`, `deterrence` or `theft exposure` term (`glossary.ts:18-430`). - still open
  - Empty states do not teach containment: the Water desk has no fence section at all (`water-desk.tsx:1143-1214`). - still open
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
