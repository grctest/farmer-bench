# Grain truck + trailer (25 short tons) - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/equipment-07-grain-truck-25t.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported, with an important new honesty finding. The truck is a real catalog machine (25 t payload, 0.35 L/km, 300 L tank, 7-day lead) and the Haul & settle wizard now shows an estimate-only settlement ticket, elevator queue days and a drying offer. Crucially, `haul-plan.ts` explicitly names destination net estimates, per-buyer receiving capacity and buyer distance/terms as **not published** rather than inventing them. What is still missing is the load itself: no axle bars, GVW bar, frost-limit readout or CDL exemption check is projected, so the compliance chip and disabled Dispatch reason the prompt asks for cannot be shown.

## What the prompt asks for

- A Haul card on full grain lots, a Truck card in Holdings, and a Compliance chip on the haul dialog.
- Manual haul work order, load dialog with weight/axle/GVW checks, elevator queue view, refuel, repair and auction.
- Load dialog: bushels stepper (whole, bounded 0 to payload max, defaulted to the legal maximum under the frost limit), buyer picker with name and distance, computed tons, per-axle weight bars and a GVW bar.
- Compliance chip states: green "Legal load", amber "Axle near limit", red "Overweight - reduce load" with the exact number to remove.
- Load footer showing distance, fuel estimate, queue wait and freight/fee beside the weight bars.
- Dispatch enabled only when legal; a haul ticket receipt with gross weight, grade, moisture, dockage, freight and net, plus "Haul another load".
- Frost months show the spring axle limit prominently; out-of-exemption shows "hire a commercial hauler or reduce distance".
- Truck wear/service/resale in the asset page; state persists across save and year boundary.
- AI cockpit shows load planning, compliance checks, queue handling and unload decisions.

## Current UX support

Legend: `yes` = whole requirement visible and operable; `partial` = visible but buried, static or generic; `no` = absent. Paths are relative to `src/_astro/src/` unless they name another package.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Shop card with payload and three prices | partial | yes | no | `shop-dialog.tsx:139-179`; `protocol.ts:3370-3389` projects `payloadTons` but row renders hp/width only |
| 25-ton payload / 300 L tank / 0.35 L/km shown | partial | partial | no | `protocol.ts:3382` payload; fuel tank in `machine-dossier.ts:223`; `fuelLPerKm` absent from `DealerMachineView` |
| Haul card on full lots / guided haul verb | yes | yes | partial | `action-catalog.ts:727-732` `haul-load`; `components/game/haul-settle-wizard.tsx:16-95` |
| Load dialog with bushel stepper + buyer picker | no | partial | no | `haul-settle-wizard.tsx:81-95` prefills lot/product/quantity/day, no bushel bounds or buyer picker |
| Axle / GVW bars + compliance chip | no | no | no | No axle/GVW fields in `protocol.ts:3449-3504` `MachineView`; codes exist in `game/language.ts:450,629,935` |
| Frost axle limit / spring restriction | no | partial | no | `language.ts:450-451,935-936` plain copy only after a rejection |
| CDL 150-mile exemption check | no | no | no | Engine gate `registry-work-order-activation.ts:82,533,556`; no projected field |
| Distance / fuel estimate / freight fee | partial | partial | no | `haul-plan.ts:37-76` ticket uses net quote + handling only; `131-147` names distance/terms not published |
| Elevator queue wait + alternate buyer | yes | yes | partial | `haul-settle-wizard.tsx:140-145` queue days/bookings; `haul-plan.ts:154-214` destination slots |
| Settlement ticket with grade/moisture/dockage/freight/net | partial | partial | partial | `haul-plan.ts:37-76` rows = quantity, net quote, gross, handling; no grade/dockage lines |
| In-dialog receipt with "Haul another load" | partial | yes | partial | `action-dialog.tsx:1043-1134` generic `ToolReceipt` + "Do another" |
| Refuel / repair / auction from truck card | yes | yes | no | `equipment-desk.tsx:1011-1065` refuel; `1750-1783` repair; `action-catalog.ts:765-777` |
| Trust: unknown queue never reads zero | yes | yes | no | `haul-plan.ts:154-214` uses `Not published` list; `equipment-desk.tsx:912-914` pattern |
| AI trace of load/queue/unload decisions | no | no | partial | `decision-trace-panel.tsx:48-57,115-190` tool-call labels only |

## Gaps

- The load dialog is a two-step lot/delivery wizard (`haul-settle-wizard.tsx:31-95`), not a weight form: quantity is `Math.max(0, Number(quantityText) || 0)` (`41-44`) with no payload bound, frost default or whole-number enforcement.
- A missing or refused load has no visual weight model: `MachineView` (`protocol.ts:3449-3504`) has `odometerKm` but no axle, GVW or payload-used fields, and `DealerMachineView` (`3370-3389`) publishes only the catalog `payloadTons`.
- The plain-language codes exist — `GVW_BREACH` (`language.ts:629-630`), `AXLE_FROST_LIMIT` (`450-451`), `SPRING_FROST_AXLE_LIMIT` (`935-936`), `PAYLOAD_EXCEEDED` (`tool-codes.ts:40`) — but they appear only as post-hoc explanations in the receipt/OutcomeBanner (`action-dialog.tsx:1095-1102`), never as a pre-commit chip or disabled reason.
- Fuel/distance/freight are genuinely not projected: `MATRIX_NOT_PUBLISHED` (`haul-plan.ts:131-147`) says buyer distance, terms and net estimates are computed inside `get_elevator_matrix` and are absent from the observation. The footer the prompt wants cannot be drawn from current data.
- The settlement ticket (`haul-plan.ts:49-65`) has quantity, net quote, gross estimate and handling; grade, moisture, dockage and freight lines from the prompt are not present.
- Alternative-buyer comparison is an action (`get_elevator_matrix`, `haul-settle-wizard.tsx:65-79`) rather than an in-wizard list; the board shows shared slots, not ranked buyers (`haul-plan.ts:154-214`).
- Raw lot and booking ids appear in the wizard subtitle (`haul-settle-wizard.tsx:120`) and prefill (`88-92`).

## Proposed UX

- **Haul card:** surface `haul-load` (`action-catalog.ts:727-732`) on full lots; reuse the Haul & settle wizard (`haul-settle-wizard.tsx`) but rename its first step "Load" and put a truck picker with payload/hours/condition beside the lot.
- **Load dialog:** a whole-bushels stepper bounded to the legal maximum, with a buyer picker showing name and distance *when published*; live tons, per-axle bars and a GVW bar with numeric labels. Dispatch stays disabled with the exact reduction written out, e.g. "Overweight by 1,200 lb - reduce load", using the codes at `language.ts:450,629,935` as the copy source. Where the engine publishes no axle data, show "Axle weights not published" instead of bars that imply a check.
- **Compliance chip:** green/amber/red with text + icon, and a frost-month label "Spring frost restriction" on the lower limit. The CDL exemption shows the published distance limit or an honest "not published" state, with "hire a commercial hauler or reduce distance" as recovery.
- **Footer + ticket:** keep the estimate-only `SettlementTicket` (`haul-settle-wizard.tsx:119-123`) and extend it with grade/moisture/dockage/freight lines *only when the engine projects them*; otherwise list them as not published. Add "Haul another load" to the receipt (`action-dialog.tsx:1043-1134`).
- **Manual / AI cockpit:** Manual keeps the same bounds in the `haul_load` schema form (`action-fields.ts:14-31`); the AI cockpit shows load legality, queue handling and unload as tool-call chips in the decision trace (`decision-trace-panel.tsx`), juice 0-1.

## Data and server needs

- Project per-load `payloadLb`, `axleLb[]`, `gvwLb`, `frostAxleLimitLb` and `cdlExemptMiles` into the turn context; today the engine computes them inside `registry-work-order-activation.ts:533-556` and only emits codes.
- Project the engine's default bushel weight and the legal-max default so the stepper can be bounded and defaulted, rather than `Number(quantityText) || 0` (`haul-settle-wizard.tsx:41-44`).
- `DealerMachineView` has `payloadTons` (`protocol.ts:3382`) but not `fuelLPerKm`; add the published burn or keep the fuel line explicitly not published.
- Grade/moisture/dockage/freight for the ticket should come from the elevator matrix projection, which `haul-plan.ts:131-147` currently declares unpublished; do not reconstruct it from market prices.
- Buyer names and distances for a named picker are not published; redaction is not the issue — the observation simply omits them.

## Accessibility

- Keyboard: stepper takes arrows and typed entry, Tab runs source → bushels → destination → checks → Dispatch, Escape cancels without leaving the yard and restores focus (`action-dialog.tsx:166`, `hooks/use-focus-trap.ts:7`).
- Axle and GVW bars expose numeric values as text (`field-pass-planner.tsx:38-50` is the existing `<meter>` pattern with `aria-valuetext`).
- Units explicit: `bu`, `tons`, `lb`, `mi`, `L`, `$`; tabular figures.
- Compliance uses text + icon, never colour alone; reduced motion makes queue updates text-only (`styles/global.css:216-217,263`).
- 360 px: bars stack as labelled rows with no horizontal overflow; 44 px targets on stepper and Dispatch; axe clean with the load dialog open.

## Player mental model and learnability

- **Prerequisites:** the student knows grain moves from field/bin to an elevator and that a truck has a payload and a legal weight limit.
- **Likely misconception:** a 25-ton truck can carry 25 tons anywhere. GVW, axle limits, spring frost restriction and the CDL distance exemption can each stop a load; all checks belong side by side before Dispatch.
- **First success:** one legal bin-to-elevator haul with a settlement ticket and the GVW bar green.
- **Teaching order:** load weights → axle/GVW → frost restriction → exemption distance → queue strategy → wear and service.
- **Safe practice:** an overweight load cannot be confirmed and a rejected haul leaves grain where it was, so early attempts cost only time.

## Usability risks

- **Guessing load size and hitting the axle limit** - prevention: axle/GVW bars update as bushels change with the exact overweight reduction; recovery: stepper trims to the legal number.
- **Missing the CDL exemption limit** - prevention: compliance chip shows the distance check before dispatch; recovery: "hire a commercial hauler or reduce distance".
- **Trust risk — estimate dressed as settled** - prevention: the ticket is explicitly estimate-only (`haul-plan.ts:37-48`) and buyer distance/net are `Not published` (`131-147`); recovery: the settled ticket from the engine appears in the journal and reconciles.
- **Unknown queue read as zero wait** - prevention: `destinationBoard` (`haul-plan.ts:154-214`) lists not-published fields and real slot capacity instead of inventing a wait; recovery: alternate buyer via `get_elevator_matrix` (`haul-settle-wizard.tsx:65-79`).
- **Disabled Dispatch with invisible reason** - prevention: button `title`/inline text carries "Overweight by N lb - reduce load" (model: `equipment-desk.tsx:1041-1059`); recovery: one-click trim.
- **Fuel absent** - prevention: refuel callout from `equipment-desk.tsx:1011-1072`; recovery: queue a refill.

## Emotional experience and pacing

- **Before:** mild logistics tension — is the load legal and is the elevator busy?
- **During:** the wait at the scale, with time passing and a choice to divert.
- **After:** quiet satisfaction from a clean ticket and fair settlement.
- **Peak and ending:** the scale ticket is the peak; the net payment line is the ending. Remove the fear of a surprise rejection at the scale.

## Juice and feedback moments

- **Load weight bars** (level 1): axle bars fill, GVW turns amber near the limit; reduced motion: numeric labels only; sound: none.
- **Truck departs** (level 2): token rolls out of the yard and queue timer starts; reduced motion: instant status line; sound: opt-in engine cue (`lib/sfx.ts:44-49`).
- **Settlement ticket** (level 2): grade/moisture/dockage/net settle line by line; reduced motion: rows at once; sound: opt-in ticket print.
- **Overweight refusal** (level 1): GVW bar flashes once with the reduction; reduced motion: static red bar with text; sound: none.

## Open questions

- Are axle bars understandable without an axle-distribution lesson, or is a single simplified limit better for students?
- How often does the frost restriction bind in a normal season, and is it taught at the right moment?
- Should queue wait cost time only, or also a visible dollar cost of driver hours — and can the engine publish that figure?

## Acceptance criteria

- [ ] A student can complete a legal bin-to-elevator haul without reading JSON or a tool name.
- [ ] Bushels are whole, bounded and defaulted to the legal maximum; every bar carries its number and unit.
- [ ] Payload, axle and GVW are previewed and enforced before Dispatch, or explicitly marked not published.
- [ ] The frost restriction and CDL exemption are explained where they apply.
- [ ] Queue wait is visible with an alternate buyer and never renders unknown as zero.
- [ ] Fuel, queue and fees are shown before Dispatch with estimates labelled.
- [ ] Dispatch ends in a haul-ticket receipt with "Haul another load".
- [ ] A rejected haul leaves grain and cash untouched.
- [ ] No raw lot/buyer/machine id appears on the load dialog.
- [ ] Truck state persists across save and year boundary.
- [ ] At 360 px the weight bars have no horizontal overflow and axe is clean with the load dialog open.

## Core dependencies (out of scope)

- Axle/GVW limits, frost restrictions, CDL exemption rules, default lb/bushel and fuel-per-km accounting are engine/compliance logic (`registry-work-order-activation.ts:82,533-556`); the UI can only display published values and codes.
- Elevator queues, grade, dockage and settlement are server-side and partly unpublished (`haul-plan.ts:131-147`).
- Used condition, lead time and starting-fleet values are catalog facts.
- A real axle/GVW preview needs a new engine projection; the UI must not fabricate bars from a catalog payload alone.
