# Combine (used class 7) - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/equipment-05-combine-class7.md` against the current FarmBench dashboard.

## Verdict

**Partially supported** - harvesting and unloading are available as generic actions and the combine appears in Holdings, but header matching, settings windows with a live loss estimate, tank fill and loss/dock reporting are not represented in the dashboard.

## What the prompt asks for

- Run a used combine profitably: acquisition, header matching, settings, unload and storage.
- Make harvest quality visible: rotor loss, cracked grain and header mismatch losses.
- Teach maintenance under pressure: a breakdown during harvest hurts.
- Keep the grain-handling chain honest: tank, truck, bin, wet holding.
- Show resale and NAV on a substantial used asset.
- Refuse a mismatched header with a crop-scope explanation and a header suggestion.
- Pause harvest at a full tank with an Unload action.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Harvest a field | yes | yes | partial | `harvest_field` action (`src/_astro/src/game/action-catalog.ts:102-110`) |
| Header configuration | partial | partial | no | `configure_machine` specialist form; no crop-scope UI |
| Settings windows + live loss estimate | no | partial | no | Generic schema sliders in `schema-form.tsx`; no loss estimate |
| Grain tank fill and unload | partial | partial | no | `unload_grain` specialist tool; no tank card |
| Loss report / cracked-grain dock | no | partial | no | Tool result text in the inbox |
| Wet holding and storage capacity | no | no | no | No storage surface; inventory is aggregated |
| Breakdown recovery | partial | partial | no | Holdings "down" plus `repair_machine` form |
| Auction net/NAV preview | partial | partial | no | Generic auction tools |

## Gaps

- The harvest action is one dialog; there is no header selector with a crop-scope checkmark or an 18% mismatch warning.
- Settings (concave, fan, speed) are raw schema fields with no in-window band, no points-per-out-of-window explanation and no live rotor-loss estimate.
- No grain-tank card exists; tank fill, 90% unload reminder and receiving capacity are invisible.
- Losses and dockage are only inbox text, not part of the lot.
- The combine's condition, hours, tank and header are not projected into the machine card (`observation.ts:83-94`).
- Wet-holding clocks and storage receiving capacity are not surfaced anywhere.

## Proposed UX

- **Combine card**: condition, hours, tank bushels, installed header, service countdown, calibration chip and resale value.
- **Header selector**: compatible headers with a checkmark, or a red "does not cover corn" warning with the mismatch loss consequence.
- **Settings panel**: concave/fan/speed sliders with a green in-window band, a live rotor-loss estimate and "your speed is costing you X bushels".
- **Harvest preview**: expected bushels, loss %, cracked-grain dock %, fuel, hours and tank fills before unload.
- **Grain tank card**: fill bar, Unload action, receiving truck/bin with capacity, wet-holding warning.
- **Loss report** after the pass: rotor, header, cracked grain, net graded bushels; auction card with net and NAV.
- Primary flow: field ready -> configure header -> settings (loss estimate) -> harvest preview -> harvest -> tank fills -> unload to truck/bin -> loss report -> repeat or stop for weather.

## Data and server needs

- Extend `TurnContext.machines` with tank bushels, fuel, hours, header id, crop scope, settings and calibration; type it as `MachineView` in `src/_elysia/app/src/protocol.ts`.
- Project storage/bin capacity and wet-holding state from the observation into a `storage` view.
- Return loss %, dock %, bushels and destination in the harvest result details so the inbox/lot can show them (`manager.ts#primitiveDetails`).
- Reuse `WeatherView.days` for harvest-window weather and `POST /api/sessions/:sessionId/preview` for the settings loss estimate.
- Keep seed redaction.

## Accessibility

- Loss and dock percentages are text with units, not only gauges.
- Settings sliders are keyboard-operable with typed values allowed.
- Warnings pair icon and text; charts have data tables.
- Reduced motion keeps the tank bar updated without animation.

## Acceptance criteria

- [ ] A student can configure a header and harvest a field without reading JSON.
- [ ] Header crop scope is checked with the mismatch loss explained.
- [ ] Settings show a live loss estimate within the published windows.
- [ ] Grain tank fill and unload are visible and gated.
- [ ] Losses and cracked-grain dock appear on the lot, not just in a log.
- [ ] Breakdown has a recovery path with contractor fallback.
- [ ] Resale/auction shows net and NAV before commitment.
- [ ] State persists across save and year boundary.

## Core dependencies (out of scope)

- Header crop scope, settings windows and loss math must be engine-exposed to be shown.
- The 365-day calibration effect on base loss is a core mechanic.
- Grain tank capacity, storage receiving and wet-holding clocks are server-side.
- Starting-fleet condition, resale values and lead times are catalog facts.
