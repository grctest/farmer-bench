# The body-condition and reserve farmer

## Verdict
Playable with manual fallback: Manual can start condition tracking, top up reserves and set a forage budget, while Guided only offers generic feed/water/status and no condition trend, reserve-days or freeze view.

## Player loop
1. Read condition score, history, trend, reserve days, feed quality, freeze state and next actions.
2. Track condition on the herd and watch the Night-updated trend.
3. Project reserve cover and top up feed and water before a freeze or shortage.
4. When a shortfall hits, read hunger/thirst tiers, condition drift and production loss, and intervene before mortality.
5. Rebuild reserves, set the forage budget, watch cover-day alerts, and compare watched versus neglected herds over the season.

## Required actions
- Orientation: `get_herd_status`, `get_observation`, `track_condition mode=start|stop`.
- Reserves: `manage_livestock action=reserves`, `manage_livestock action=feed|water`.
- Forage: `manage_forage action=budget|status`.
- Evidence and settlement: `get_welfare_report`, `end_phase`/`advance_one_day`.

## UX coverage
| Action | Guided Farm | Manual | AI | Gap |
|---|---|---|---|---|
| Herd status | Yes (`get_herd_status`) | Yes, herd picker | Job only | No condition trend or reserve days in Guided |
| Track condition | Missing | Yes (`herdId`, mode) | Job only | No Guided action or trend chart |
| Top up reserves | Missing | Yes via `manage_livestock` | Job only | Guided only has feed/water, not reserves |
| Forage budget/status | Missing | Partial | Job only | `lotId`/`storageId` hidden; budget works |
| Welfare report | Missing | Yes (read-only) | Job only | No welfare index card |
| Feed / water | Yes | Yes | Job only | No shortage tier warning |
| Time advance | Yes | Yes | n/a | No freeze or cover-day prompt |

## Critical gaps
1. **No condition surface.** Body-condition score, trend, reserve days, feed quality and freeze state are not shown as a card; `get_herd_status` output lands in the Inbox.
2. **Guided lacks the persona actions.** `action-catalog.ts:41` has no `track_condition`, reserves or forage entry.
3. **Forage ids are hidden in Manual.** `schema-form.tsx:378` suppresses `lotId`/`storageId`, so only aggregate budget controls are usable.
4. **Shortage attribution is weak.** Hunger/thirst tiers and affected heads are not surfaced (a core limitation the UI does not compensate for).
5. **No seed control.** Watched-versus-neglected comparison cannot be reproduced from the session form.

## Recommended UX
1. Add a **Condition & reserves** card: BCS, 7-day trend, reserve days for feed and water, quality, freeze fraction, and worst hunger/thirst tier.
2. Add Guided chores **Track condition**, **Top up reserves** and **Set forage budget**.
3. Show a forecast: days of cover versus days until the next freeze or phase, with a one-click top-up.
4. Add cover-day and reserve alerts to the journal with the enabling action.
5. Expose forage lots/storage as entities or render hinted text inputs instead of hiding them.
6. Add seed input to the session forms.

## Priority
P1: condition/reserve card and Guided reserve actions. P2: forage entity pickers. P2: cover-day forecast. P3: welfare index and seed input.

## Acceptance script
1. Start a farm with a herd and confirm no condition chore exists (current) or open Track condition after the fix.
2. Start tracking; the card shows BCS, trend and reserve days.
3. Advance a Night; the trend updates from the new score.
4. Drop feed below the reserve line; a hunger tier and production-loss warning appears.
5. Top up reserves; the next Night shows reduced drift and no mortality.
6. Set a forage budget and confirm cover-day alerts follow it.
7. Repeat on a fixed seed and compare a watched versus neglected herd.

## Core dependencies (out of scope)
- BC-02: standard `herdStatus` never exposes the worst hunger/thirst tier or affected heads.
- BC-03: no body-condition factor reaches cull value.
- `track_condition`, `manage_livestock`, `manage_forage` and `get_welfare_report` exist in core; no new core tool is needed.
