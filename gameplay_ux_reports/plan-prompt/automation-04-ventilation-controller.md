# Ventilation controller - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/automation-04-ventilation-controller.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported. The controller is a real published asset: 1,800,000¢ capital, 120,000¢/yr service, 4 kW, a 40-head gate, 0.75 h/day saved with 0.25 h still required, and the `frost_heater` rule (`src/farmbench/engine/automation-profiles.ts:95-105`). The frontend has a plain-language rule summary for `frost_heater` ("Turns on frost protection for the bound site when a frost is forecast") (`src/_astro/src/game/automation-plan.ts:711-712`), a classified nightly log that will accept the delivered code (`automation-plan.ts:354-364`, `:391-397`), an installed-asset card with condition/10% marker, kW, rule, target, labour and last run (`src/_astro/src/components/game/equipment-desk.tsx:2310-2452`), and a weather strip that publishes today's hazards and work windows (`src/_astro/src/components/game/weather-strip.tsx:103-170`). The gap is the *comfort story*: there is no barn-climate widget joining temperature, humidity, heat index and frost-tonight on one card; no statement that the controller only supports health on bound, powered, serviced frost nights; and the weather strip says "Today only — the engine publishes no future-day verdict" (`weather-strip.tsx:163-168`), so the incoming-frost lesson has no forward view.

## What the prompt asks for

- Barn climate on one card: temperature, humidity, heat index and frost forecast.
- Controller effect shown as herd health support on frost nights, not a mystery buff.
- Power dependence: 4 kW; a grid outage without backup means no climate control.
- Upkeep: condition wear, 120,000¢ service, 10% service-due alert.
- Bind `frost_heater` explicitly and show when unbound; show the target barn and herd.
- Manual tools to buy/bind/service/sell and check status and power, plus manual ventilation.
- Nightly log that says "ran — herd health supported" or why it missed, with the missed night kept visible.
- In-dialog receipts for buy/service/sell and a deal (capital + 4 kW + what support covers) before commitment.
- AI cockpit view of binding and frost-night response.
- Accessibility: °C/humidity/kW as text+icon with tabular figures, Escape with discard guard, 360 px stacking, axe clean.

## Current UX support

Legend: yes = a dedicated working surface; partial = a generic or read-only surface covers part of it; no = nothing in the dashboard presents it.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Installed controller card (condition/10%/kW/rule/target) | partial | partial | no | `equipment-desk.tsx:2310-2452`; gauge `target={10}` `:2379-2390`; kW `:2370-2372` |
| Plain-language `frost_heater` rule summary | partial | partial | no | `RULE_SUMMARIES.frost_heater` `automation-plan.ts:711-712`; `ruleSummary` `:727-732` |
| Barn climate: temperature/humidity/heat index on one card | no | no | no | no climate widget; weather strip shows tMax/tMin/precip only `weather-strip.tsx:43-68` |
| Frost-tonight chip / forecast | partial | no | no | hazard chips (regime, heat dome, smoke, lightning) `weather-strip.tsx:105-152`; no frost chip |
| Health-support effect on frost nights | no | no | no | engine notice "held confinement health steady" `automation-effects.ts:589-590`; no UI reading of it |
| Power 4 kW and outage reliance | partial | partial | no | kW chip `equipment-desk.tsx:2370-2372`; seam `power-panel.tsx:130-285` |
| Service fee and 10% marker | partial | partial | no | Service button with cost `equipment-desk.tsx:2416-2431`; 120,000¢ `automation-profiles.ts:98` |
| Bind barn/herd by picker | partial | partial | no | generic `set_automation` drawer `equipment-desk.tsx:2243-2307`; `ruleEditPrefill` `automation-plan.ts:694-705` |
| Nightly ran/missed log | partial | partial | no | `automationLogEntries` `automation-plan.ts:381-421`; rendered `equipment-desk.tsx:2585-2647` |
| Missed-night consequence kept visible | partial | partial | no | log entries persisted in feed; no frost-specific consequence card |
| Manual ventilation action | no | no | no | no ventilation chore in `action-catalog.ts`; only generic automation tools |
| 40-head gate / cap preview | no | partial | no | gate on refusal only; cap shown once asset exists `equipment-desk.tsx:2314-2316` |
| Labour 0.75 h saved / 0.25 h kept | partial | partial | no | header `equipment-desk.tsx:2331-2335`; asset line `:2396-2403` |
| Empty state with cost and head gate | no | no | no | generic "No automation, controller or transfer records reported." `:2184-2187` |
| AI binding / frost response | no | no | partial | tool-name trace `decision-trace-panel.tsx:86-103` |

## Gaps

- No barn-climate card. The weather strip's `DayCell` publishes `tMaxC`, `tMinC`, `precipMm` and a band (`weather-strip.tsx:43-68`) but no humidity, heat index or frost flag; there is no join into herd/barn views.
- The health-support promise is unstated. The engine says "Ventilation controller held confinement health steady" (`automation-effects.ts:589-590`), but the dashboard shows only a generic "Last run: ran" (`equipment-desk.tsx:2404-2409`) with no health effect or its conditions.
- Frost has no forward view. The strip says "Today only — the engine publishes no future-day verdict" (`weather-strip.tsx:163-168`), so "an incoming frost" cannot be taught from the current surface.
- Rule/target mismatch persists. The generic rule drawer can say "No rule" (`equipment-desk.tsx:2222-2226`, `:2255-2307`) while the installed card says bound (`:2358-2364`); `automationPlan` warns from a record with no rule field (`automation-plan.ts:195-239`).
- No manual ventilation action exists in `action-catalog.ts`; the prompt's fallback chore is unavailable.
- No buy dialog previews capital, 4 kW, 40-head check and the limits of support; profile numbers are published (`automation-profiles.ts:95-105`) but only surface on refusal.
- No-op/power nuance: power codes exist (`automation-plan.ts:347-352`) but there is no frost-specific "missed night" card with the consequence kept visible.
- Empty state is generic (`equipment-desk.tsx:2184-2187`); AI view is tool names only (`decision-trace-panel.tsx:86-103`).

## Proposed UX

- **Barn climate widget** on the farm HUD and herd/barn screen: temperature °C, humidity %, heat index (labelled 0-10 scale if that is what the engine publishes), "frost tonight" chip and ventilation status. Each value is text+icon; a missing reading says "not available," never 0.
- **Controller card** (reuse `equipment-desk.tsx:2339-2449`): condition with 10% marker, `4 kW` chip, `frost_heater` chip using `ruleSummary` (`automation-plan.ts:711-712`), target barn and herd by name, "Last frost night: health supported / did not run — reason", "0.75 h/day saved · 0.25 h still needed."
- **Support statement** on the card and in the buy preview: "Supports herd health on frost nights when bound, powered and serviced; it does not treat disease or replace manual ventilation." This mirrors the engine's honest wording (`automation-effects.ts:589-590`, `automation-plan.ts:711-712`).
- **Buy dialog**: capital 18,000.00, 120,000¢/yr service, 4 kW of Y kW supply, current head vs 40, the 20-asset cap, cash before → after, receipt with the next frost night it is ready for.
- **Bind dialog**: barn and herd pickers by name (`ruleEditPrefill` already carries `fieldId`/`herdId`/`assetId`, `automation-plan.ts:694-705`), a "what this rule does and does not cover" explainer, and Escape/focus return (`action-dialog.tsx:264`).
- **Service dialog**: condition before → 100%, fee, receipt. **Sell**: resale plus the rule unbound.
- **Nightly log**: frost-night line "Day 44 · controller ran — herd health supported"; a miss reads "did not run: no power / rule unbound / worn out → Check power / Bind rule / Service" and stays visible (`automation-plan.ts:381-421`).
- **AI cockpit**: job card with binding state, frost alert response and the resulting health meter, at level 0-1.

## Data and server needs

- Publish barn temperature, humidity and heat index per barn, and a frost-tonight forecast tied to the night; the strip currently has only temperature/precip (`weather-strip.tsx:43-68`).
- Publish a health-support readout (before/after meter or an explanatory sentence) on the `AUTOMATION_VENTILATION_DONE` notice; today the UI cannot say what was supported.
- Publish the 40-head gate, 4 kW, service fee and labour split to the buy form from `automation-profiles.ts:95-105`, not only on refusal.
- Publish the bound barn and herd display names on the asset row, not only `targetId` (`equipment-desk.tsx:2394`).
- Fix the last-run join so rule-bound nights map to the asset (`observe-views.ts:2731-2734`).
- Add a manual ventilation chore to the catalog or remove the promise from the UI.
- Redaction: asset/barn ids are hover titles; labels are "Ventilation controller · North barn." Clinical weather numbers keep units.

## Accessibility

- Keyboard path: Office → Equipment → Automation card → rule/service dialog; focus returns to the card on close (`action-dialog.tsx:264`, `:312-314`).
- Temperature, humidity, heat index and status use text + icon, not colour alone; a frost chip must say "frost tonight" in its accessible name.
- °C, humidity %, kW and h/day use `tabular-nums` and units; `MetricGauge` (`components/common/game-ui.tsx:138-202`, `:192`) announces the condition with its 10% target.
- Reduced motion disables any fan animation; at 360 px the climate widget stacks in one column with no horizontal overflow and dialog buttons keep 44 px targets; axe clean with the rule picker open.

## Player mental model and learnability

- **Prerequisites:** barns get hot and cold, animals suffer from both, and fans use power.
- **Likely misconception:** the controller is a magic comfort buff. It only helps on frost nights when `frost_heater` is bound, powered and serviced; the card must show all three (today only rule/power are partially shown).
- **First success:** bind `frost_heater`, survive one frost night, and read "health supported" beside the herd meter.
- **Teaching order:** reading the climate widget → buying and binding → frost-night effect → power → condition and service.
- **Safe practice:** appears after a heat/frost event, with manual ventilation still available (the chore must be added).

## Usability risks

- **Believing the controller protects while idle** - prevention: rule chip and power state beside the health effect; recovery: nightly log says exactly why it missed.
- **Ignoring an incoming frost** - prevention: frost-tonight chip and alert; recovery: manual ventilation plus service/bind fix.
- **Overlooking service** - prevention: 10% marker; recovery: one-click service.
- **Trust risk — "health +0.5" as a promise** - prevention: describe it as support and label the figure an estimate; recovery: the herd chip shows the actual meter.
- **A missing health reading dressed as a gain** - prevention: "health not available," never +0.5; recovery: link to the live meter.
- **A disabled Buy with no visible reason** - prevention: under 40 head or at cap, button says "Needs 40 head — you have 26"; recovery: reason links to holdings.

## Emotional experience and pacing

- **Before:** worry — a cold snap is coming and the barn is exposed.
- **During:** reassurance as the climate widget and controller card stay steady through the night.
- **After:** relief the herd came through, or a clear explanation if it did not.
- **Peak and ending:** the frost-night survival line is the peak; the morning herd-health check is the ending. Remove anxiety that the machine is doing something invisible.

## Juice and feedback moments

- **Frost-night run** (level 2): the climate widget settles and the herd meter ticks up with a "health supported" line; reduced motion: instant values; sound: none.
- **Rule binding** (level 1): the `frost_heater` chip locks onto the card; reduced motion: instant; sound: none.
- **Heat/frost alert** (level 1): an alert card appears with the forecast and a next action; reduced motion: same; sound: none.

## Open questions

- Does the climate widget teach humidity and heat index, or is one temperature enough?
- Do students understand "health support" as different from treatment?
- Should a missed frost night ever cost an animal, or only health points?

## Acceptance criteria

- [ ] A student can buy, bind and service the controller without reading JSON or a tool name.
- [ ] Purchase and service show a preview and confirmation.
- [ ] Frost-night outcomes appear in the log and inbox.
- [ ] The rule-bound state is visible and an unbound controller does nothing.
- [ ] Power loss stops it and names the next action; condition decay and 10% alert are visible.
- [ ] The 40-head minimum and cap are enforced clearly; labour saved/kept appear in the crew panel.
- [ ] Resale updates cash and NAV once.
- [ ] The climate widget reads temperature, humidity and heat index with units; a missing reading says "not available."
- [ ] An unbound, unpowered or worn controller is shown as idle and the log never claims a health gain it did not apply.
- [ ] At 360 px the widget and dialogs do not overflow and axe is clean with the rule picker open.
- [ ] A test would fail if the frost-night support claim appeared while the rule was unbound.

## Core dependencies (out of scope)

- The health effect, condition decay, power gating and frost forecast are engine/weather rules (`automation-effects.ts:589-590`, `automation-profiles.ts:95-105`).
- Barn temperature, humidity and heat index come from the weather system; the UI can only project what is published.
- Herd health and welfare are livestock engine state; power behavior comes from the power system.
