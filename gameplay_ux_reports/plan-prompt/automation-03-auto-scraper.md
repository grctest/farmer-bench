# Auto scraper - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/automation-03-auto-scraper.md` against the current FarmBench dashboard.

## Verdict

Partially supported - the scraper can be bought, bound and serviced through generic automation tools, but there is no scraper card, pen-cleanliness line, manure-stream delta or nightly log in the dashboard.

## What the prompt asks for

- Make the scraper's effect concrete: it scrapes the pen and roughly 40% less manure accumulates in the herd's manure stream.
- Teach upkeep: 2 kW, nightly condition wear, a 240,000¢ service, and a worn scraper that quietly stops.
- Make the rule binding visible: `overnight_work_continuation` must be bound or nothing runs.
- Show the trade: 1 h/day saved, 0.25 h/day still required, plus the manure-handling relief.
- Keep it honest: a no-op night is reported as such.
- A Machinery card in Holdings, an Automation panel entry, a pen "Cleanliness" line and a manure-stream delta in the Holdings card.
- A scraper card with condition bar, 10% marker, 2 kW chip, rule chip, last run and manure avoided this week.
- A nightly log with ran/did-not-run reason and manure delta; a power card; an empty state with cost.
- Warnings: scale not met, no rule, no power, worn out, cap reached.
- 60-head minimum; crew panel shows 1 h saved / 0.25 h required; the manual pen-cleaning chore remains.
- Keyboard path, text+bar+icon condition/power, tabular manure units, reduced motion.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Buy scraper with preview | partial | partial | partial | `buy_automation` specialist tool in More tools; generic dry-run preview, no capital/upkeep/manure reduction |
| Bind `overnight_work_continuation` | partial | partial | partial | `set_automation` schema accepts the rule; no rule drawer or bound/unbound state |
| Scraper card in Holdings | no | no | no | `holdings-card.tsx` has no automation section; animals/equipment/workers/buildings/inventory only |
| Pen cleanliness line and manure delta | no | partial | no | `holdings-card.tsx` has no manure section; manure is only a raw record/product |
| Condition bar, 2 kW, last run | no | partial | no | `get_automation_status` returns it, but only as an inbox entry when explicitly called |
| Nightly log with reason | no | no | no | No nightly log projection; journal only records player turns |
| Service with cost confirm | partial | partial | partial | `service_automation` exists; the fee is not shown before confirmation |
| Power card | partial | partial | partial | `get_power_status` exists; no power card in either HUD |
| Crew labour saved/remaining | partial | partial | no | `workforce-panel.tsx` has no automation hours line |
| AI scraper decisions | no | no | no | `AIScreen.tsx` raw log; transcript tool names only |

## Gaps

- `TurnContext` has no automation-asset or manure-stream projection; `holdings-card.tsx` cannot show a scraper or the manure delta.
- `action-catalog.ts` has no automation verbs; the tools are specialists with raw names in More tools.
- `schema-form.tsx` exposes `ruleType`/`assetId` without the rule explainer or a target picker.
- `preview-results.tsx` shows changed sections, not the expected manure reduction or the head-count gate.
- `journal-panel.tsx` cannot show a nightly "no change" line; there is no farm-log concept.
- `workforce-panel.tsx` has no saved/remaining labour line.
- `language.ts` explains generic codes but has no scraper-specific miss reasons.

## Proposed UX

- **Scraper card (Automation panel):** condition bar with the 10% marker, 2 kW chip, rule chip, last run and "manure avoided this week". A footer shows "1 h saved / 0.25 h needed".
- **Pen cleanliness line:** on the herd/pen card, a manure trend with two series - "with scraper" and "without" - and a label attributing the difference to the scraper. The estimate is marked as an estimate.
- **Nightly log:** "Auto scraper ran - manure build-up reduced by 480 kg" or "did not run: no power / no rule", with a next-action link.
- **Power card:** 2 kW draw against supply, with a "Report outage" action.
- **Purchase dialog:** capital, upkeep, 2 kW, head-count check and expected manure reduction.
- **Empty state:** "No scraper yet. Pens fill with manure each day; a scraper costs X¢ and cuts that build-up", with a Buy button.
- **Flow:** pen manure rises -> buy -> bind rule -> nightly log -> service at 10% -> outage handling.

## Data and server needs

- Add `automationAssets` and a `power` block to `TurnContext`; expose the manure multiplier and the per-herd manure stream in a typed `manure` projection.
- Add a nightly log / inbox entry with asset, manure delta and miss reason.
- Return purchase (capital, upkeep) and service (fee) details in `PreviewResult.details`.
- Attribute the scraper's effect to the asset id so the UI can draw the with/without comparison.
- Surface the 60-head minimum and 20-asset cap from the profile.

## Accessibility

- Keyboard path to the card and dialogs; focus trapped in purchase/service.
- Condition and power are text + bar + icon.
- Manure quantities use tabular figures with units.
- Reduced motion disables the scraper animation.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The manure-stream reduction is visible and attributed to the scraper.
- [ ] Power loss or a worn condition stops it with a next action.
- [ ] The 60-head minimum and cap are enforced clearly.
- [ ] Resale updates cash and NAV once.

## Core dependencies (out of scope)

- The 0.6 manure multiplier, condition decay and power gating are engine rules.
- Herd manure production and nutrient content come from the livestock and nutrient systems.
- Power comes from the power system.
