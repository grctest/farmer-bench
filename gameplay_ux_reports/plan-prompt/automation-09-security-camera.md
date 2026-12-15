# Security camera - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/automation-09-security-camera.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the camera exists as a real automation asset with the exact 400,000¢ capital, 30,000¢ annual service, 0.5 kW load and 0.1 h/day labour effect, and the Equipment desk shows its condition gauge, rule chip, service fee and nightly notice beside the power panel; but no screen presents it as a security asset: there is no camera card with a bound-rule toggle and a single next action, no per-asset night report that says "Ran" or "Skipped: no power", no theft-loss comparison or labelled deterrence breakdown, and the Security desk declares the already-published deterrence factor "unavailable".

## What the prompt asks for

- Buy, place, power, bind and maintain a camera as a capital asset with visible upkeep: 400,000¢ capital, 30,000¢/yr service, 0.5 kW load, 0.1 h/day saved labour.
- Make value legible: theft losses before and after, deterrence contributions labelled by source (camera, other controls, patrol freshness), a clamped outcome range, and no promise beyond the simulation.
- Teach the trade-off against the alternatives and keep condition, service-due and power outages visible before protection silently stops.
- A Guided Farm "Protect the farm" task card with a four-step checklist (camera → power → rule → patrol), a night report entry and a low-condition follow-up card.
- A camera detail card: name, condition bar with percentage and text status, service-due chip, power badge (grid / generator / none), bound rule, last-night outcome, one primary next-action button.
- A purchase dialog with first-year cost, kW load against reserve, labour saved, a shared-deterrence honesty note, and the asset count against the cap; a bounded quantity stepper.
- A rule picker (security rule plus optional patrol) and an on/off toggle labelled with its consequence ("paused - no protection tonight"); every disabled action names its reason on its face.
- A security overview: 30-day theft losses, a labelled deterrence breakdown, and a clamped range rather than one mystery multiplier.
- A night report with one row per automation asset and an explicit skip reason; a power cross-link listing camera load with total automation load and backup reserve.
- Before commitment: full first-year cost, power impact on backup hours, cap count, and what the camera will and will not do. After: ledger lines, a map badge and a journal entry with the counterfactual, not "you feel safer".
- Condition drops one step per executed night; service-due at 10% with one-click service; at 0 the camera stops and the night report says so; a grid failure shows "Camera offline: power unavailable" with reduce load / start generator / report outage.
- Sale previews resale value and the rule that will be unbound; purchase, service and sale end on an in-dialog receipt; the night report row is the receipt for each night.
- An empty state that explains what a camera does; a Guided Farm checklist that completes at first purchase and grows into a seasonal security review.
- AI cockpit: the model's purchase, binding and service calls in the transcript, a condition-over-time sparkline, a power-load row and a theft-loss chart with the model's decisions marked.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Camera as priced asset with upkeep and load | partial | partial | no | profile `automation-profiles.ts:161-170`; asset card `equipment-desk.tsx:2166-2277`; no catalog chore for `buy_automation` |
| Camera detail card with condition, power, rule, last night, next action | partial | partial | no | condition gauge with 10% target `equipment-desk.tsx:2204-2215`; rule summary `equipment-desk.tsx:2279-2411`; last run `equipment-desk.tsx:2245-2260`; no power source, no next action |
| Bind / pause security rule with consequence-labelled toggle | partial | partial | no | rule catalogue `equipment-desk.tsx:2279-2411`; plain summary `automation-plan.ts:716-718`; `set_automation` rules `observe-views.ts:2735-2740` |
| Power load against reserve | partial | partial | no | `PowerPanel` `equipment-desk.tsx:2480-2486`, `power-panel.tsx:124-266`; load line `equipment-desk.tsx:2135-2148` |
| Night report row per asset with explicit skip reason | partial | partial | partial | nightly log `equipment-desk.tsx:2413-2478`, `automation-plan.ts:320-418`; camera notice is labelled "Delivered" `automation-plan.ts:352-362` |
| Theft losses over 30 days / before-after comparison | no | no | no | only inbox text filtered for theft `security-desk.tsx:772-774,996-1015`; no theft-loss slice exists |
| Deterrence contributions labelled by source | no | partial | no | engine builds the factors `farm-security.ts:477-522`; only one number is projected `observe-views.ts:2909-2915`; rendered `security-desk.tsx:732-744` |
| Patrol freshness and camera condition in the security view | no | no | no | `patrolDaysRemaining` and `securityCameras` exist `farm-security.ts:524-587` but are not projected; desk says "unavailable" `security-desk.tsx:823-836` |
| Purchase preview with cash, kW, cap | partial | partial | no | generic action dialog preview `action-dialog.tsx:467-500`; cap only on refusal `operations.ts:674-735` |
| Service due at 10% with one-click service | partial | partial | no | gauge `equipment-desk.tsx:2204-2215`; Service button with fee `equipment-desk.tsx:2241-2255`; `service_automation` `operations.ts:788-842` |
| Sell with resale preview and clean rule unbind | partial | partial | no | Sell button `equipment-desk.tsx:2171-2190`; dry-run preview `action-dialog.tsx:467-500`; no unbind preview |
| Guided Farm task card / checklist | no | no | no | `suggestions.ts:105-200` covers pest, frost, heat and lots only; no security suggestion in `hints.ts` |
| Map badge / holdings security row | no | partial | no | generic automation records in the Holdings-style list `equipment-desk.tsx:2018-2060`; no camera badge on `farm-board.tsx` |
| AI purchase / bind / service calls with condition and theft charts | no | no | partial | live timeline `AIScreen.tsx:90-96`; decision trace names tools only `decision-trace-panel.tsx:70-90,135`; `RunDetail.tsx:580` |

Legend: yes = a dedicated working surface; partial = a generic or read-only surface covers part of it; no = nothing in the dashboard presents it.

## Gaps

- The camera has no home in the Security desk. Cameras live in `automationAssets.assets` (`automation-assets.ts:333-340`), while the desk only lists `context.records` matching `/control/i` in its control catalogue (`security-desk.tsx:766-768,864-896`); the asset never appears with its condition, rule or power state there.
- Security desk self-contradiction: it renders `theftDeterrenceFactor` in the Gate access card (`security-desk.tsx:732-744`) yet tells the player the factor is "not a dashboard value" (`security-desk.tsx:823-827`) and that the desk "cannot show" it (`security-desk.tsx:1016-1019`). The data is present (`observe-views.ts:2911`).
- Patrol cover is invisible: `patrolDaysRemaining` is computed (`farm-security.ts:566-567`) but dropped by `observation.ts:2357-2361`, so the "patrol freshness" contribution the prompt wants labelled cannot be shown.
- No theft-loss history or 30-day chart. The only theft trace is free-text inbox filtering (`security-desk.tsx:772-774`), and no slice publishes settled theft losses per day.
- The night notice is mislabelled. `AUTOMATION_SECURITY_MONITORED` is classified as delivered (`automation-plan.ts:352-362`), even though the camera is `notice_only` (`automation-assets.ts:754-771`) and its own message says it "changes no state" (`automation-effects.ts:822-836`). A player reads "Delivered" as protection delivered.
- Last-night outcome can be blank. The asset card joins executions by `asset:<id>` (`observe-views.ts:2748-2750`) while rule-bound nights record the rule id (`automation.ts:743`), so a successful camera night can read "Last run: Not published" (`equipment-desk.tsx:2245-2260`).
- No power-source badge on the camera row and no per-asset "unpowered" state; `PowerPanel` only shows aggregate load and a paused-automation list (`power-panel.tsx:182-248`).
- No rule pause toggle with a consequence label; the rule list shows an enabled/paused badge and Cancel (`equipment-desk.tsx:2317-2407`) but never says "no protection tonight".
- No Guided Farm security card, no four-step checklist, no map badge, and no empty state that explains what a camera does (the generic automation empty text is `equipment-desk.tsx:2009-2012`).
- No AI-side observability of the camera beyond the tool name in a trace: no condition sparkline, power row or theft chart (`decision-trace-panel.tsx:70-90`).

## Proposed UX

- **Security desk camera card** (top of the desk, above Gate access): `🎥 Yard camera · CAM-1` with a condition bar (`86% · good`), a service chip when due, a power badge (`0.5 kW · grid` / `generator` / `none`), a rule chip (`Night security · bound` or `paused - no protection tonight`), and one primary verb chosen by state: `Bind rule`, `Service · 30,000¢`, `Start generator` or `Review last night`.
- **Four-step protection checklist** inside the card: Camera ✓ · Power ✓ · Rule ✗ (Bind rule) · Patrol ○ (optional, 7-day cover left). Each unmet step is a row with its own button; the checklist collapses to one summary line once complete.
- **Last-night line** under the card: `Night 34 · Ran · deterrence applied` or `Night 34 · Skipped: no power` plus a `Why` expander that quotes the engine reason and links the fix.
- **Security overview panel**: a 30-day theft-loss sparkline/table, then a deterrence breakdown as labelled rows - `Camera ×0.25`, `Lighting ×0.90`, `Patrol (fresh) ×0.90`, `Exposure ×1.20`, `Clamped result ×0.27` - with a plain sentence: "These combine; one camera is not a shield." Each row names whether it is active today.
- **Purchase flow**: Shop/Automation entry opens the standard action dialog with the deal line first: `400,000¢ capital + 30,000¢/yr service + 0.5 kW - deters theft, shared with controls and patrols`. Below it: `Backup reserve 18 h → 16 h at this load`, `Assets 2 of 6`, and a quantity stepper bounded by the cap with the count beside it.
- **Receipt**: after purchase, `Bought 1 yard camera · -400,000¢ · cash 1,240,000¢ → 840,000¢ · rule unbound · next: bind the night rule`. Service receipt: `Condition 86% → 100% · -30,000¢`. Sale receipt: `+120,000¢ resale · unbound: night security`.
- **Night report table** in the Equipment desk: one row per asset with columns Asset · Ran/Skipped · Reason · Deterrence · Next action; skipped rows sort first and never disappear.
- **Sale preview** in the action dialog: `Resale 120,000¢ · unbinds night security · the camera stops protecting tonight`, with the rule named before the confirm button.
- **Empty state**: "No cameras yet. A camera deters theft at night, but it needs power and a bound rule - and it is one part of the defence." with `Buy a camera` and `Read how deterrence works`.
- **Guided Farm suggestion**: when the farm holds valuable inventory or a theft posts, a card `Protect what you built` with the four-step checklist and the current weakest step as its button.
- **Map badge**: a small camera glyph on the farmstead tile with a state dot and a text label in the tile legend, not colour alone.
- Primary flow: theft or inventory risk → card → checklist step → action dialog with the deal line → receipt → night report line → next morning the card shows what changed, or what did not and why.

## Data and server needs

- Project `securityStatusView` into `infrastructure.perimeter`: `securityCameras` (id, conditionPct, powered) and `patrolDaysRemaining` (`farm-security.ts:524-587`), so the desk stops saying "unavailable".
- Add a per-source deterrence breakdown (camera, each control, patrol, exposure, clamp) from the same computation as `theftDeterrenceFactor` (`farm-security.ts:477-522`) rather than a client-side re-derivation.
- Publish a bounded theft-loss history (day, lossCents, cause, asset ids) from the Night theft settlement in `finance/transfers-night.ts:200-215`.
- Extend `AutomationAssetDeskView` (`protocol.ts:1967-1990`) with `powerSource`, `ruleEnabled`, `lastNightOutcome` and `lastNightReason`, and fix the last-run join or key it by rule id (`observe-views.ts:2748-2750`, `automation.ts:743`).
- Expose `buy_automation`, `set_automation`, `service_automation` and `sell_automation` as catalog actions with `assetKind` and `assetId` pickers so the camera is buyable from Shop → Automation (`action-catalog.ts`, `entity-options.ts:469`).
- Publish the purchase cap and 0.5 kW profile to the purchase form as current state, not only on refusal (`operations.ts:674-735`).
- Mark notice-only assets in the night log payload so the UI can label "Monitored (no state change)" instead of "Delivered" (`automation-assets.ts:754-771`).
- AI cockpit: reuse the decision trace with per-call result fields (cost, condition after, rule after) and a run-scoped condition and theft series from the same slices.

## Accessibility

- Keyboard path: Security tab → camera card → checklist row → action dialog; the dialog traps focus and returns it to the camera card on close (`action-dialog.tsx:137`).
- Condition is text plus a labelled progress bar ("86% · good"), never colour alone; power and rule states are words, not just badges.
- Units on every number: ¢, kW, %, h/day, h; tabular figures for the condition, load and money rows.
- The night report is a real table with headers and a caption; the deterrence breakdown has a screen-reader sentence that lists each contribution in order.
- Reduced motion: no map pulse, no camera glyph travel; the night line and checklist flip instantly.
- At 360 px the camera card, checklist, night table and dialog stack without horizontal overflow; the night table becomes labelled rows; every row action and dialog control keeps a 44 px target; axe clean with the purchase dialog open.

## Player mental model and learnability

- **Prerequisites:** the student knows valuable inventory can be stolen and that protection usually takes several measures.
- **Likely misconception:** one camera guarantees no theft. Deterrence is multiplicative and shared with controls and patrol freshness, so the overview must show labelled contributions and a clamped result, never one mystery multiplier.
- **First success:** complete the four-step checklist - camera, power, rule, patrol - and read a night line that says "Ran" with the deterrence applied.
- **Teaching order:** the theft-loss line, the purchase and its costs, rule binding, power and the night report, then service and patrol pairing.
- **Safe practice:** the card appears after the first theft or when valuable inventory exists; the checklist walks the loop once with each step reversible (rule pause, patrol optional).

## Usability risks

- **Buying a camera with no power or rule** - prevention: the checklist shows all four steps and the card always names the weakest one; recovery: each missing step has its own button, and the night line names the skip reason.
- **Reading deterrence as a guarantee** - prevention: copy says it is shared and clamped, and the breakdown lists each source; recovery: the 30-day loss chart shows what actually happened.
- **Ignoring condition decay** - prevention: a service-due chip at 10% plus a HUD follow-up; recovery: one-click service keeps the camera in place and restores 100%.
- **A "Delivered" night line read as protection delivered** - prevention: notice-only assets are labelled "Monitored - no state change" with the engine sentence; recovery: the deterrence row and the night reason sit together.
- **Selling leaves a dangling duty** - prevention: the sale preview names the rule that will be unbound; recovery: unbinding happens in the same action and the receipt says so.
- **A disabled Buy with no visible reason** - prevention: at the cap, short cash or duplicate, the button states which and the alternative ("Sell a worn camera first"); recovery: it links to the existing asset or the finance screen.
- **A missing condition or power value read as fine** - prevention: an unpublished condition says "not available" and an unpowered camera is a named state, never a green badge; recovery: the next-action button covers power, service and rule.

## Emotional experience and pacing

- **Before:** a sting - something was taken, or something valuable is unguarded, and the card names the exposed inventory.
- **During:** purposeful setup - a short checklist with clear costs, no form wall.
- **After:** guarded calm backed by a night report, not a vague feeling; the receipt and the night line are the proof.
- **Peak and ending:** the first night line that says "Ran" is the peak; the 30-day theft-loss comparison is the ending. Remove false safety - never "you feel safer".

## Juice and feedback moments

- **Night report line** (level 1): one row per asset, a status word, the reason and the deterrence applied; reduced motion: the same table; sound: none.
- **Checklist completion** (level 2): the four steps check off in a 40 ms stagger and the map badge settles; reduced motion: instant checks; sound: none.
- **Theft comparison** (level 2): the before/after loss bars settle with a plain sentence and the exact figures; reduced motion: a data table; sound: none.

## Open questions

- Can a student tell what patrol freshness contributes without a patrol-system explanation, or does the breakdown need a one-line primer?
- Is a single camera ever worth 400,000¢ capital against typical theft losses, or is the cap the real teacher?
- Should the deterrence clamp be explained in numbers to the player or kept as a range with a "shared" note?

## Acceptance criteria

- [ ] A student can buy, bind and power a camera without reading JSON or a tool name.
- [ ] The camera card always shows condition, power, bound rule and the single best next action.
- [ ] The purchase preview includes capital, yearly service and power load before confirmation.
- [ ] Deterrence is explained as shared across camera, other controls and patrol freshness; copy never implies a guarantee.
- [ ] A service-due warning appears at 10% with a one-click service action.
- [ ] The night report explains every skipped execution and never silently drops protection.
- [ ] Selling previews the resale value and unbinds the rule without leaving a dangling duty.
- [ ] The theft-loss comparison is visible in the journal and can be reopened later.
- [ ] The purchase dialog shows capital, yearly service, the 0.5 kW load and the asset count against the cap, and the receipt settles them once.
- [ ] Deterrence contributions are labelled by source and the outcome is a range, never a settled multiplier or a guarantee.
- [ ] A missing condition, power or reserve reading says "not available", never 0 or a full bar.
- [ ] At 360 px the card, night report and dialogs do not overflow horizontally, and axe is clean with the purchase dialog open.
- [ ] A test fails if the camera is labelled "Delivered" when its effect is notice-only, or if the Security desk denies a factor the observation publishes.

## Core dependencies (out of scope)

- Theft-event generation, the final deterrence clamp and the exact condition-decay arithmetic live in the core. The camera's Night effect is notice-only; making the camera itself reduce theft would be an engine change, so the UI can only present the disclosed deterrence factor and history honestly.
- Power availability and generator reserve are engine-owned; the UI reads and explains them rather than recomputing them.
- The asset cap, purchase price and resale formula are catalog/engine values; the UI displays them and never invents them.
