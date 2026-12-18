# Diesel - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/input-12-diesel.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported.** The Machinery desk has a genuine Fuel card: a yard-tank gauge with litres and capacity, a live quoted price with a since-last-quote delta, a low-reserve badge, a delivery ladder of volume tiers with an active tier marked, a delivery-fee line, a delivery review showing `Max N L` and tank-after, machine tanks with usable litres and rated L/h, low-reserve badges and refuel buttons, and a paused-work-order warning (`src/_astro/src/components/game/equipment-desk.tsx:857-1025`). Supply shocks are listed on the Market desk with severity, price multiplier, rationing percent and an expiry day (`src/_astro/src/components/game/market-desk.tsx:1131-1164`), and the deal preview prints shocks beside a product (`src/_astro/src/game/action-summary.ts:174-190`). Missing: the delivery form is a generic `refuel` on a *machine*, not a depot delivery with litres-to-tank, tier/fee/total preview and overfill refusal (`src/_astro/src/game/action-fields.ts:1069-1080`); there is no "days of work left", no shock-labelled quote with `until Day N` wording, no receipt showing tank/cash before -> after, and raw ids (`machineId`, `shockId`) appear on player surfaces.

## What the prompt asks for

- Give the player a fuel depot with a tank gauge, capacity and a small visible reserve.
- Show volume-tier pricing and the delivery fee as a ladder before any purchase.
- Put per-operation burn on machines and work orders, so fuel is a cost the player can reason about.
- Make supply shocks visible with a price or rationing banner and an expiry date.
- Keep delivery honest: no overfill, no free litres, no stale shock price.
- Guided Farm: `Fuel tank` card under Machines; `Diesel` in the Shop; low-fuel alert on machine cards; market ticker banner during a shock.
- Manual: `More tools` -> `Machinery` -> `Buy fuel` / `Inspect tank`; delivery form with litres and price ladder; machine fuel panel.
- AI cockpit: a fuel log with deliveries, burns, shock prices and decisions.
- Litres field as whole litres, min 1, max tank headroom, with stepper and quick chips; tier/fee/total update on change, not submit.
- Units: `L` (or `gal`), `$` and cents, per-litre price at engine precision; tank picker by location/capacity, delivery from history by row.
- Tank gauge with reserve line, tier mark and `Days of work at current pace`; price ladder table; delivery review with `Max N L`; machine burn table; shock banner; fuel history.
- Before-delivery price/fee/total/tank-after/shock; on-delivery journal line and gauge rise; on-operations litres used; on-shock banner and new quote; warnings.
- In-dialog receipt with seal, tank and cash before -> after, tier/fee, `Do another`; deal before commitment; shock honesty with expiry and old/new prices side by side.
- Tutorials, later layers (tank expansion, delivery calendar, `Fuel planner` badge), failures, crew/automation and AI reasoning.
- Accessibility: numeric gauge plus text status, table headers, text shock announcement, reduced motion, keyboard path with discard guard, 360 px stacking, 44 px targets and clean axe.

## Current UX support

Legend: yes = working surface today; partial = reachable but missing the decision-critical piece; no = absent.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Fuel tank gauge + capacity | yes | yes | no | Yard tank litres/capacity, `MetricGauge`, low-reserve badge (`equipment-desk.tsx:860-896`) |
| Visible reserve | yes | partial | no | `at reserve` badge and machine reserve line (`equipment-desk.tsx:875-879`, `:1001-1005`); `no free litres` not stated |
| Volume-tier ladder | yes | yes | no | `sortedFuelTiers` with min litres and discount, active tier marked (`equipment-desk.tsx:462-480`, `:920-938`) |
| Delivery fee before purchase | partial | partial | no | `deliveryFeeCentsPerL` line (`equipment-desk.tsx:939-947`); no per-delivery total in the form |
| Live price per litre | yes | partial | no | `quoteCentsPerL` and since-last-quote delta (`equipment-desk.tsx:867-874`); engine precision not guaranteed in display |
| Days of work left | no | no | no | No "days at current pace" field; machine L/h rated is shown (`equipment-desk.tsx:997-999`) |
| Buy fuel delivery form | partial | partial | no | `refuel` action targets a machine with `litres` and `source` (`action-fields.ts:1069-1080`); no depot delivery action |
| Overfill refusal / `Max N L` | partial | partial | no | Review shows `Max N L · tank after` (`equipment-desk.tsx:957-960`); litres field has no max (`action-fields.ts:1071-1078`) |
| Litres stepper + quick chips | partial | yes | no | `refuel.litres` min 1, step 1, unit L, quickValues `[100,500,1000]` (`action-fields.ts:1071-1078`) |
| Per-operation burn on work orders | partial | partial | no | Machine rated L/h (`equipment-desk.tsx:997-999`); fuel burn parsed in automation (`automation-plan.ts:29`, `:243-268`); no work-order burn line |
| Supply shock / rationing banner | yes | yes | no | Market desk shock list with severity, multiplier, rationing, expiry (`market-desk.tsx:1131-1164`); fuel card says the split is not published (`equipment-desk.tsx:897-915`) |
| Shock quote labelled with expiry | partial | partial | no | Shock row says `ends Y{...} day N` (`market-desk.tsx:1161-1163`), but the fuel quote itself is not tied to a shock or refreshed side by side |
| Fuel history / receipts | partial | partial | no | Generic journal (`journal-panel.tsx`); no running balance or in-dialog fuel receipt |
| Tank picker by location | no | no | no | `refuel.source` options are `Yard`/machine-style (`action-fields.ts:300-301`, `:1079`); no multi-tank picker |
| No ids on player surfaces | no | no | no | `machineId` printed in fuel list (`equipment-desk.tsx:992`), `shockId` in shock list (`market-desk.tsx:1141`) |
| Deal before commitment | partial | partial | no | Generic deal lines with shocks (`action-summary.ts:174-190`, `:372-393`); no litres/tier/fee/tank-after/cash-after block |

## Gaps

- **The delivery form refuels a machine, not the depot.** `refuel` requires `machineId` and `litres` with an optional `source` (`action-fields.ts:1069-1080`); the prompt's depot buy with litres to the yard tank, tier and fee has no dedicated action.
- **No max on litres.** `refuel.litres` has `min: 1` but no `max` (`action-fields.ts:1071-1078`), so overfill can only be refused server-side; the quick chips (`100, 500, 1000`) do not match the prompt's `100 / 400 / Fill`.
- **No days-of-work figure.** The card shows capacity and rated L/h (`equipment-desk.tsx:997-999`) but never converts the tank into days at current pace.
- **Shock is not tied to the quote.** The fuel card explicitly says `The supply-shock and macro split behind the move is not published` (`equipment-desk.tsx:912-913`); the shock list shows an expiry (`market-desk.tsx:1161-1163`) but no `until Day N` label on a quote and no old/new side-by-side refresh.
- **No receipt.** No `ReceiptStage` line for litres delivered, tier, fee, tank and cash before -> after; the generic receipt (`action-dialog.tsx:1043`) is not fuel-specific.
- **Raw ids.** `machineId` (`equipment-desk.tsx:992`) and `shockId` (`market-desk.tsx:1141`) reach player surfaces.
- **No running fuel balance history.** Only a generic journal exists (`journal-panel.tsx`).
- **AI trace has no fuel detail.** No delivery log with tier/shock decisions is published to the cockpit.

## Proposed UX

- **Fuel card (reuse the Machinery card):** keep the yard gauge, quoted price and delta, low-reserve badge, tier ladder, fee line and review block (`equipment-desk.tsx:857-976`); add `Days of work at current pace` from capacity and reported burn, and label the reserve line in words.
- **Depot delivery flow (one shell, `ActionDialog`, `action-dialog.tsx:115`):** `More tools` -> `Machinery` -> `Buy fuel` with a tank picker by location/capacity, a whole-litre stepper bounded to headroom with quick chips `100 / 400 / Fill`, and a live ladder table (`components/ui/table.tsx`) highlighting the active tier, price per litre, delivery fee and total. `Inspect tank` reuses the same card.
- **Overfill refusal:** `Max N L` offered beside the refusal with the entered litres preserved (`equipment-desk.tsx:957-960`); never silently clamp. The form max comes from headroom (`action-fields.ts:1071-1078` needs a `max`).
- **Deal before commitment:** litres, tier, price per litre, fee, total, tank after and cash after plus whether a shock is active and its expiry, all in one `PreviewPanel` (`game-flows.tsx`).
- **Shock banner:** a static text banner `Diesel +N% until Day D` with a countdown from `expiresDay` (`market-desk.tsx:1161-1163`), replacing the raw `shockId`; when it ends, show the old and new quote together (`game-ui.tsx:752` Clock for the countdown).
- **Machine burn:** reuse the machine tank list with names (not ids), usable litres and rated L/h (`equipment-desk.tsx:985-1009`), and add a work-order burn line from the automation burn projection (`automation-plan.ts:243-268`); low fuel offers `Refuel from tank` beside the paused order (`:1011-1025`).
- **Receipt:** `N L delivered - $X settled` with tier and fee lines, tank and cash before -> after and `Do another` via `ReceiptStage` (`action-dialog.tsx:1043`); the journal line is a pointer to it.
- **Modes:** Guided Farm gets the card and shock banner; Manual gets `More tools` -> `Machinery` -> `Buy fuel` / `Inspect tank` with the schema form (`schema-form.tsx`); the AI cockpit gets a fuel log with deliveries, burns, shock prices and decisions (`decision-trace-panel.tsx`).

## Data and server needs

- Publish a depot-delivery tool with litres bounded to tank headroom, tier price, fee and a total, or state it is out of scope (`src/_elysia/app/src/sessions/tools.ts`).
- Publish days-of-work-left from published burn and capacity (`automation-plan.ts:243-268`; `equipment-desk.tsx:997-999`).
- Publish a shock link on the diesel quote with an expiry day so the quote can carry `until Day N` and refresh side by side (`market-desk.tsx:1131-1164`).
- Publish the engine's exact per-litre price so display precision matches settlement (`equipment-desk.tsx:867-874` says the engine settles the price).
- Publish tank identity by location/capacity for a multi-tank picker; replace `machineId` / `shockId` with names (`equipment-desk.tsx:992`, `market-desk.tsx:1141`).
- Publish a fuel history with running balance and a receipt pointer (`journal-panel.tsx`).
- Only RNG-seed keys are redacted (`src/_elysia/app/src/sessions/observation.ts:255-278`), so fuel and market state are safe to show.

## Accessibility

- The gauge has a numeric litre value, unit and text status (`Low` / `Reserve` / `Full`), not colour alone (`equipment-desk.tsx:883-895`).
- Prices show currency per litre and total; volumes show `L` or `gal` per setting (`action-fields.ts:1076`).
- The ladder is a real table with `<th scope>` headers and keyboard navigation (`components/ui/table.tsx`).
- Shock changes are announced as text, not only a ticker colour; reduced motion stops ticker scrolling (`hooks/use-reduced-motion.ts`).
- Keyboard path: fuel card -> delivery form -> litres -> review -> receipt -> `Done`, focus returning to the card; Escape closes with a discard guard when litres are entered (`action-dialog.tsx:76`, `:264`, `:284`).
- At 360 px gauge, ladder and review stack in one column with no horizontal overflow; stepper and chips keep 44 px targets; accessible names match visible labels (`Litres`, `Delivery fee`, `Tank after`).

## Player mental model and learnability

- **Prerequisites:** the student knows machines burn fuel and that a tank can be refilled (`glossary.ts:529`).
- **Likely misconception:** filling the tank is always best. The ladder must show the cheaper per-litre tier beside cash tied up and capacity (`equipment-desk.tsx:920-947`).
- **First success:** plan a delivery inside headroom, see tier price and fee and confirm once.
- **Teaching order:** read the gauge and reserve, read the ladder, deliver within capacity, watch a burn, react to a shock.
- **Safe practice:** the delivery form previews litres, tier, fee and total before any cash moves (`equipment-desk.tsx:949-975`).

## Usability risks

- **Overfilling the tank** - prevention: a `max` on litres and `Max N L` in the review (`equipment-desk.tsx:957-960`); recovery: refusal offers the maximum and keeps the entry.
- **Buying into an expiring shock price** - prevention: shock banner carries expiry and quote (`market-desk.tsx:1161-1163`); recovery: refreshed quote shows old and new price.
- **Running a machine dry mid-operation** - prevention: low-fuel alert and reserve line (`equipment-desk.tsx:1001-1005`); recovery: `Refuel from tank` beside the paused order (`:1011-1025`).
- **Overfill refusal with no next step** - prevention: `Max N L` beside the refusal with litres preserved; recovery: a refusal that cleared the form would read as "nothing happened".
- **Shock price read as standing price** - prevention: every quote during a shock carries `until Day N`; recovery: expired quote replaced with old and new side by side.
- **Empty tank read as zero cost** - prevention: gauge shows `0 L` with reserve line and `Days of work: 0` in words; recovery: delivery form opens with the last tier preselected.

## Emotional experience and pacing

- **Before:** routine maintenance with a budget eye.
- **During:** planning around tiers, fees and a shock - a small market game.
- **After:** confidence, or a wince when the shock ends and the price moves (`equipment-desk.tsx:897-915`).
- **Peak and ending:** the shock banner is the peak of urgency; a running balance in history is the quiet ending.
- **Feeling to remove:** the suspicion that a quoted price is stale or hides a fee.

## Juice and feedback moments

- **Delivery confirmed** (level 2): the gauge rises once and the ladder row settles; reduced motion: instant gauge; sound: none.
- **Shock banner** (level 1): a static text banner with percent, expiry and countdown (`market-desk.tsx:1131-1164`); reduced motion: same; sound: none.
- **Machine low fuel** (level 1): the machine card shows the percentage and a refill link (`equipment-desk.tsx:1001-1005`); reduced motion: same; sound: none.

## Open questions

- Should the ladder recommend a volume, or only show the tiers (`equipment-desk.tsx:920-938`)?
- Is a shock best taught by a banner, a price-history sparkline, or both?
- How many litres of reserve make an operation feel safe without encouraging hoarding (`equipment-desk.tsx:977-980`)?

## Acceptance criteria

- [ ] A student can explain why a larger delivery is cheaper per litre and when not to buy one.
- [ ] The price ladder, fee and total are visible before confirming (`equipment-desk.tsx:920-975`).
- [ ] Overfilling is refused with the maximum shown, never silently clamped (`action-fields.ts:1071-1078` needs a max).
- [ ] Machine operations draw from the tank and show their burn (`automation-plan.ts:243-268`).
- [ ] A shock changes the quote while active and stops after its end date (`market-desk.tsx:1161-1163`).
- [ ] Litres and cash move exactly once per delivery.
- [ ] No raw tool name, JSON or engine id appears; the delivery is opened from history, not typed (`equipment-desk.tsx:992`, `market-desk.tsx:1141`).
- [ ] The litres field is bounded, unit-labelled and steppable, and the review shows tier, fee, total, tank after and cash after before `Confirm`.
- [ ] Every delivery ends in an in-dialog receipt with the settled total and `Do another`, and the shock quote carries an expiry day (`action-dialog.tsx:1043`).
- [ ] At 360 px gauge, ladder and review do not overflow, axe reports no serious/critical violations, and a test names "overfill is refused with the maximum offered, never clamped".

## Core dependencies (out of scope)

- Bulk-discount rates, delivery cost, base diesel price, shock/rationing rules and per-operation burn rates are engine-owned (`equipment-desk.tsx:462-480`, `automation-plan.ts:243-268`).
- Tank capacity and reserve are engine state; the UI must display the same numbers the engine enforces.
- Fuel price shocks are part of the market event system; the quote's precision and settlement are engine-owned (`equipment-desk.tsx:971`).
- Whether a depot-delivery tool exists is a tool/catalog decision; `refuel` currently targets a machine (`action-fields.ts:1069-1080`).
