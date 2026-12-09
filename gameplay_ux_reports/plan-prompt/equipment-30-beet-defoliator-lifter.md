# Beet defoliator + lifter set - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/equipment-30-beet-defoliator-lifter.md` against the current FarmBench dashboard.

## Verdict

**Partially supported** - lifting, clamping and co-op delivery tools exist, but there is no contract card, clamp panel or settlement sheet, so the frost/tare/sugar chain is invisible even though the tools can execute it.

## What the prompt asks for

- The 42-day lead and three distinct price figures shown before buying or leasing.
- Sugar-beet-only scope, 200 hp tractor and 2.5 ac/h pace taught before commitment.
- The whole chain staged: co-op contract → lift → clamp → hold 10-30 days with frost protection → deliver and settle on sugar/tare.
- Frost, tare and clamp loss visible and consequential.
- Machine lifecycle: service, repair, lay-up, resale.
- A contract card with a red "No contract - roots may be refused" state.
- A pre-lift dialog and pass card, a clamp panel with days/temperature/protection, and a settlement sheet explaining sugar and tare in dollars.
- An AI-cockpit trace of contract check, lift, clamp hold, frost protection and settlement.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Buy / lease with 42-day lead and price triad | partial | partial | no | `buy_machine` / `lease_machine` specialist forms; `shop-dialog.tsx` shows no catalog prices or lead time |
| Co-op contract card and no-contract state | partial | partial | no | `sign_specialty_contract`, `get_specialty_terms` are raw tools; no card or warning state |
| Configure 200 hp tractor, beet scope | partial | partial | no | `configure_machine` raw form; no crop-scope filtering (`action-catalog.ts#fieldTargets`) |
| Lift with pass card / clamp fill | partial | partial | no | `Harvest a field` exists; no pass card or clamp fill |
| Clamp hold with days and frost protection | partial | partial | no | `store_root_crop` accepts clamp fields; `configure_root_store` exists; no clamp panel or daily line |
| Deliver and settle on sugar/tare | partial | partial | no | `deliver_to_coop` and settlement tools exist; no settlement sheet |
| Warnings (no contract, day 31, frost, tare) | no | no | no | Alerts arrive only as generic context alerts (`evidence-lists.tsx`) |
| Service / repair / lay-up / resale | partial | partial | no | Specialist tools only |

## Gaps

- No contract surface: the player cannot see contracted acres, delivery window or expected price without running a tool and reading the inbox.
- Clamp state (days held, temperature, frost protection, projected sugar/tare change) is not projected into `TurnContext`, so no panel can exist without server work.
- No unit conversion or band display for sugar (11-21%) and tare (4-20%).
- `journal-panel.tsx` renders settlement as a code and message, not a dollars breakdown.
- `shop-dialog.tsx` has no beet-specific entry; the machine is reachable only through the generic Buy machinery form.

## Proposed UX

- **Shop card** "Beet defoliator + lifter set": Specialist T3 badge, 3 m, 2.5 ac/h, "Sugar beet only", 200 hp, Buy $85,000 / Resale $44,625 / Lease $1,912.50-month, 42-day delivery. A "What can it lift?" expander lists sugar beet only.
- **Beet desk** (new card beside the Hud when a beet field or beet contract exists): three stacked cards.
  - **Contract card:** co-op name, contracted acres, delivery window, expected price per tonne; red state "No contract - roots may be refused" with "Open contract" as the primary action.
  - **Clamp card:** roots held, days in clamp against the 10-30 window, temperature, frost-protection toggle with tonight's forecast, and "projected sugar/tare change per night" as two numbers with units.
  - **Delivery card:** deliver button, tonnes, and the last settlement summary.
- **Pre-lift wizard.** Field acres, sugar potential, tare risk, frost forecast, clamp space and cost preview. Refuse with a sentence when clamp space is insufficient.
- **Pass card.** Acres, roots lifted, clamp fill and wear.
- **Settlement sheet.** Tonnes delivered, sugar % band, tare % band, deductions and net payment as a captioned table, plus one plain sentence ("You delivered 120 t at 17.2% sugar and 8% tare; net $X").
- **Daily clamp line** in the journal: "Day 14 - sugar holding, frost risk tonight - protect?" with Protect / Skip buttons that show the consequence of each.
- **Machine dossier** for service/repair/lay-up/resale.

## Data and server needs

- Project the clamp/root-store lots (weight, sugarPct, tarePct, days held, temperature, frostProtected, condition) into `TurnContext`; the observation has root-store state but `protocol.ts` has no storage or clamp view.
- Project the active specialty contract (buyer, acres, window, price) and a `beetContract` summary.
- Add structured `details` to `TurnResultView` for delivery and settlement (tonnes, sugar, tare, deductions, net cents) so the settlement sheet is not parsing prose.
- Expose frost forecast for the clamp nights from the existing `weather.days` projection (already 7 days in `observation.ts`).
- Keep the engine's actual contract rule: the UI must show exactly what the engine does (hard gate or fallback), not promise a stricter gate.

## Accessibility

- Keyboard path contract → lift → clamp → deliver, with focus trapped in each dialog and restored.
- Sugar and tare shown as numbers with units and as plain sentences; frost status uses icon plus text.
- Settlement lines are a table with headers and a caption; tabular figures throughout.
- Reduced motion for the pass animation; the clamp day counter updates without animation.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can go from contract to delivered roots without touching JSON.
- [ ] The 42-day lead is shown before buying/leasing.
- [ ] Sugar-beet-only scope and 200 hp are enforced and explained.
- [ ] The no-contract state is visible, and its consequence is real, not hidden.
- [ ] Clamp days and frost protection visibly change sugar/tare.
- [ ] The settlement sheet explains how sugar and tare became dollars.

## Core dependencies (out of scope)

- Sugar percentage, tare and clamp quality math live in the engine.
- Whether a missing co-op contract is a hard gate or only a fallback is a core rule question; the UI must show exactly what the engine does.
- Clamp frost-loss modelling and delivery windows are engine-side.
