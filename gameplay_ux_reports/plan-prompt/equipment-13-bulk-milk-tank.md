# Bulk milk tank - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/equipment-13-bulk-milk-tank.md` against the current FarmBench dashboard.

## Verdict

**Partially supported** - tank cooling and CIP actions exist through `manage_dairy` and milk lots appear in inventory, but there is no gauge, temperature chart, pickup scheduler or dump-loss preview.

## What the prompt asks for

- Make the cold chain visible at a glance: volume, temperature, headroom, time-to-pickup and quality grade.
- Teach the thresholds that matter: 3 °C target, 4 °C safe maximum, 9 °C full dump.
- Make cooling failure a dramatic, recoverable event with a countdown rather than a hidden dice roll.
- Show lost milk as money, not just a log line.
- Keep condition, service, repair, winter lay-up and resale on one asset page.
- Keep every pickup, dump and repair traceable in records.
- Provide a tank gauge widget, cooler-failure alert, pickup scheduling card, post-dump loss card, tank asset page, pickup scheduler, dump confirmation and records.
- Support a milk-room crew duty and a policy that may auto-dump only under an explicit rule, with every auto-dump logged.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Tank gauge (volume / temp / headroom) | no | partial | no | `manage_dairy action=get_dairy_status` returns it as inbox text; no gauge widget |
| 3 / 4 / 9 °C thresholds explained | no | no | no | No UI anywhere states the bands |
| Cooler-failure alert with countdown | no | no | no | Engine alert text only (`evidence-lists.tsx:143-239`); no countdown card |
| Recover: repair / dump / pickup | no | partial | no | `manage_dairy` offers `cool_tank` / `service_cooler`; no dump or pickup verb in the UI |
| Dump confirmation with money lost | no | no | no | No dump action is exposed; milk loss is a ledger posting behind a tool call |
| Schedule a pickup | no | no | no | No pickup tool exists in the registry; milk leaves through sale tools |
| Tank condition and repair | no | partial | no | Holdings shows condition/down (`holdings-card.tsx:64-81`); repair is a separate form |
| Winter lay-up / resale | no | partial | no | Tools exist (`lay_up_machine`, `sell_machine`) but no tank page connects them |
| Records of temperature events, pickups, dumps | partial | partial | no | Generic entity records (`records.ts:135`); no tank history |

Legend: yes = a dedicated player-facing surface; partial = reachable through a generic form, list or log; no = absent.

## Gaps

- **No cold-chain surface.** Tank temperature, litres, capacity, dump share and grade exist in `manage_dairy` output but are never rendered as a gauge or graph; the only path is a manual tool call followed by reading the inbox.
- **`manage_dairy` is a JSON-ish form.** It has no declared schema, so Manual shows a key/value editor with `action`, `herdId` and other ids typed by hand (`schema-form.tsx:856-877`).
- **No threshold teaching.** 3/4/9 °C and their consequences are absent from the UI, so the player cannot anticipate a dump.
- **No failure triage.** A cooler failure produces an alert line, not a modal with Repair / Dump / Find pickup and a projected dump time.
- **No pickup scheduling.** There is no registered pickup tool; `sell_bulk_lot`/`sell_product` settle milk, so the prompt's "schedule pickup" verb is engine-absent (see Core dependencies).
- **No dump preview.** The player cannot see litres and dollars before a dump, and there is no explicit confirmation.
- **Tank capacity is invisible before purchase.** The 2,000 L gate and the machine's `milkCapacityL`/`milkUsedL` live in `get_machinery_status` output, not in the shop card.
- **AI review is absent.** The cockpit log does not show the temperature trace or the model's cooling/dump decisions.

## Proposed UX

- **Tank widget** on the dairy card: "1,340 / 2,000 L - 3.4 °C - pickup in 2 days", turning amber at 4 °C with "Warming: 6.2 °C".
- **Cooler-failure alert** as a focus-trapped card: "Cooler stopped - milk warming ~3 °C per tick", projected dump time, and three buttons: Repair, Dump, Find pickup.
- **Pickup / sale panel:** expected volume, grade band, payment estimate, truck availability, and a confirm step.
- **Dump confirmation:** volume, reason chips (spoiled, wrong cow, contamination), money lost, required confirm.
- **Tank asset page:** big volume gauge with fill marks, temperature line chart with 3/4/9 bands, headroom, condition ring, hours, service due, cooler status and pickup ETA.
- **Records tab:** temperature events, pickups, dumps, repairs.
- **Primary flow:** gauge warns -> alert opens with countdown -> repair or dump or pickup -> result posts -> graph shows the event and the inbox gets a receipt.

## Data and server needs

- Promote the tank status payload (`tankTempC`, volume, capacity, dumpShare, grade, bound machine) into a typed `BulkTankView` on the dairy card rather than only the tool result.
- Add `milkCapacityL` / `milkUsedL` / cooler state to the machinery projection (`observation.ts:83`).
- Give `manage_dairy` a declared schema with an action enum and contextual fields.
- Add typed records for temperature events, dumps and pickups to `collectEntityRecords` (`records.ts:135`).
- If a pickup verb is added, expose it as a session route with a preview of volume, grade and payment; until then, link the tank card to the existing bulk sale tools.
- Typed preview details for cooling cost, dump loss and repair quote.

## Accessibility

- The alert card traps focus with Repair / Dump / Find pickup in order; Escape returns to the dairy card.
- Temperature bands use labels and hatching as well as colour; the current value is always text.
- Reduced motion updates the graph without animation and keeps the "hum" indicator static.
- Numbers show L, °C, h and money; the time-to-dump estimate is spelled out ("about 2 ticks").
- Screen-reader labels exist for the gauge and each chart band.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The 3/4/9 °C thresholds and their meanings are explained in the UI.
- [ ] A cooler failure produces a visible countdown and at least two valid recovery actions.
- [ ] A dump always previews lost volume and money and requires confirmation unless a player-set policy auto-dumps.
- [ ] A full tank blocks milking and offers pickup/dump.
- [ ] Every pickup, dump and repair appears in the journal and records.
- [ ] Retrying a failed pickup/repair does not double-post money.
- [ ] Tank condition is shown to affect cooling in the preview, not only in a hidden formula.

## Core dependencies (out of scope)

- The exact warming rate, cooler-capacity math, quality grades, milk prices and dump penalties are engine-owned; the UI surfaces their outcomes.
- Ambient-temperature influence must come from the engine; do not draw a weather-driven warming curve the simulation does not use.
- A dedicated pickup-scheduling verb and a player-initiated dump action must exist in the engine before the UI can offer them; today milk settles through sale tools.
- Thermostat calibration exists only if the engine consumes it; otherwise show temperature status as read-only.
- Auction fees, depreciation and repair quotes are engine economics.
