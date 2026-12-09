# Combine (class 9) - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/equipment-06-combine-class9.md` against the current FarmBench dashboard.

## Verdict

**Partially supported** - the class-9 combine can be ordered and driven through the same generic machinery and harvest forms as the class-7, but the harvest-capacity comparison, the 35-day order clock and the 420-bushel tank story have no dashboard surface.

## What the prompt asks for

- Acquire the class-9 combine deliberately, respecting the 35-day lead before harvest.
- Show the capacity gain over class 7: 420 bu tank, 45 L/h burn, faster acreage and higher stakes.
- Keep loss, cracked grain and header matching front and center.
- Make grain handling the real bottleneck when it is.
- Keep a $240,000 asset's NAV, service and resale legible.
- Warn when delivery lands after the harvest window.
- Pause harvest when storage is full with an actionable path.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Order new / used / lease | partial | partial | no | `buy_machine`/`lease_machine` via `shop-dialog.tsx` and specialist forms |
| 35-day lead countdown | no | no | no | No on-order card; `cancel_machine_order` is unlinked |
| Class 7 vs class 9 capacity compare | no | no | no | No compare component |
| Header match and settings loss | no | partial | no | `configure_machine` form; schema sliders in `schema-form.tsx` |
| 420 bu tank and unload flow | partial | partial | no | `unload_grain` specialist tool; no tank card |
| Storage-full pause | no | no | no | No storage surface |
| Breakdown with replacement lead | partial | partial | no | Holdings "down", generic repair form |
| Auction net and NAV preview | partial | partial | no | Generic auction tools |

## Gaps

- No capacity comparison exists between combines; the Shop cannot even list both with tank, burn and acres/day.
- The 35-day order clock is invisible; there is no delivery-vs-harvest-window warning.
- The machine card lacks tank capacity, burn rate, header and service state (`observation.ts:83-94`).
- Settings loss is not estimated before the pass, and the loss report is inbox text.
- Grain handling is unrepresented: no truck/bin receiving capacity, no wet-holding warning, no "storage full" pause.
- A $240,000 purchase moves NAV with no attribution line.

## Proposed UX

- **Harvest Capacity card** in Shop: class 7 vs class 9 in tank, burn, expected acres/day and price, with a one-line "when the bigger machine pays" framing.
- **Order planner**: order date, delivery date and the harvest window it must beat; a warning when it cannot.
- **On-order card**: countdown, deposit, cancel terms.
- **Combine card**: condition, hours, 420 bu tank, header, service, calibration, bound orders.
- **Settings panel**: windows with live loss and "your speed is costing you X bushels".
- **Unload card**: tank fill, receiving truck/bin, storage capacity, wet-holding warning.
- **Loss report**: rotor, header, cracked grain, net graded bushels; auction card with net and NAV.
- Primary flow: capacity card -> order planner -> order -> countdown -> arrival -> header/settings -> harvest -> tank -> unload/storage -> loss report.

## Data and server needs

- Extend `TurnContext.machines` with tank capacity/fill, fuel, burn, hours, header, calibration and service; add `MachineView` to `src/_elysia/app/src/protocol.ts`.
- Project on-order records and storage receiving/wet-holding state from the observation.
- Return loss/dock/bushels/destination in harvest result details for the lot and inbox.
- Reuse `POST /api/sessions/:sessionId/preview` for settings-loss and purchase previews; `WeatherView.days` for the harvest window.
- Keep seed redaction.

## Accessibility

- All values have text equivalents; settings are keyboard sliders with typed entry.
- Warnings are icon + text; reduced motion keeps the tank bar readable.
- Tabular numbers and AA contrast.

## Acceptance criteria

- [ ] The 35-day lead is visible before ordering and tracked afterward.
- [ ] The class-9 capacity gain over class-7 is explained, not just priced.
- [ ] Header matching and settings loss are previewed.
- [ ] The 420 bu tank and unload flow are visible in play.
- [ ] Breakdown recovery accounts for the long replacement lead.
- [ ] Auction preview shows net cash and NAV.
- [ ] State persists across save and year boundary.

## Core dependencies (out of scope)

- Order lead, catalog condition and starting-fleet omission are server facts.
- Loss math, tank capacity and calibration effects are engine mechanics.
- Grain receiving and wet-holding clocks are server-side.
- Auction and lien settlement are core.
