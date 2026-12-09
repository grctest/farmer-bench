# The metered-export-outage-lien farmer

## Verdict
**Playable with manual fallback.** Power export, outage response, generator fuel and lien release all exist as dispatcher tools, but Guided Farm has no power, lender or NAV surface, so the strategy runs only in Manual with no asset dashboard.

## Player loop
Own an export-capable energy asset, accrue and settle metered export revenue, keep critical chores alive through a multi-day grid outage with a generator that auto-transfers and burns fuel, watch the lien on the export asset while borrowing, post a payoff to release it, settle the export once, and confirm the asset is counted once in both holding and forced-liquidation NAV.

## Required actions
- Power and export: `get_power_status`, `get_grid_status`, `sell_power_export`, `settle_power_export`, `report_grid_outage`, `refuel_generator`, `get_enterprise_status`.
- Automation: `buy_automation` (generator auto-transfer), `get_automation_status`, `repair_infrastructure_asset`.
- Lien and credit: `pledge_collateral`, `pay_off_lien`, `release_lien`, `get_lender_status`, `request_credit`, `get_credit_status`, `get_upcoming_obligations`.
- Evidence and NAV: `get_nav_breakdown`, `get_inventory`, `get_observation`.
- Clock: `end_phase`, `advance_one_day`.

## UX coverage
| Action | Guided Farm | Manual | AI | Gap |
|---|---|---|---|---|
| See grid/export meter | No | Yes - `get_power_status` / `get_grid_status` to Inbox | No | No power card on any surface |
| Export and settle | No | Yes - both `sell_power_export` and its `settle_power_export` alias are in the tool browser | No | No meter, no settlement history |
| Survive an outage | No | Partial - `report_grid_outage`, `refuel_generator` and alerts are available | No | No outage banner or critical-load view |
| Generator readiness | No | Yes - `buy_automation`, `refuel_generator`, `get_automation_status` | No | Fuel/auto-transfer state not shown anywhere |
| Lien gate and release | No | Yes - `pay_off_lien`, `release_lien`, `pledge_collateral`; no lien picker | No | No lender/pledge panel |
| NAV basis | Partial - HUD shows the NAV total only | Partial - `get_nav_breakdown` in Inbox | No | No asset-level NAV view |
| Advance | Yes | Yes | Yes | None |

## Critical gaps
- No power enterprise surface: the player cannot see export accrual, outage state, generator fuel, auto-transfer readiness or the lien badge without calling read tools one by one.
- Lien tools are Manual-only and have no entity picker; loan, lien and pledged-asset ids must be typed from Inbox text.
- The outage is an event, but there is no incident card that pairs the outage with the required response tool; only generic alerts appear.
- No NAV breakdown or forced-liquidation basis view, so the "valued once" check is not visually verifiable.
- No seed or opening-scenario selection (the seed exists in the API but is not in the form), and no stance/observability control.
- The AI cockpit cannot be configured with this strategy, a scenario, or a stance; it streams logs only.

## Recommended UX
- Add a **Power** card to Guided: grid status, export meter this period, outage banner with affected chores, generator fuel and auto-transfer toggle, and Export/Settle buttons.
- Add a **Lender** card: pledged assets with lien amounts, payoff and release buttons, covenant status, and a link from the lien refusal message to the release action.
- Expose the NAV breakdown as an expandable drawer with the holding and forced-liquidation columns side by side.
- Put outage and lien notices at the top of the Journal with the enabling tool as a button, not just text.
- Add entity options for loans, liens and power assets; add seed/scenario/stance fields to session creation; add a strategy prompt and scenario selector to the AI cockpit.

## Priority
P2 - a niche enterprise with a complete tool set; the missing power/lien dashboard is the sole blocker to a Guided experience.

## Acceptance script
1. Start a Manual session, buy or activate an energy asset, and confirm `get_power_status` reports export accrual.
2. Settle an export and confirm cash posts exactly once; check `get_nav_breakdown`.
3. Pledge the export asset as collateral, then attempt a structure sale; confirm the refusal names `pay_off_lien`/`release_lien`.
4. Pay off and release the lien, retry the sale, and confirm success.
5. Force or wait for a grid outage; confirm export pauses, the incident is reported, and critical chores continue while generator fuel drains; refuel and confirm recovery.
6. Confirm the export asset appears once in both NAV bases.

## Core dependencies (out of scope)
- Opening-scenario selection is absent from `createRun`/`CreateSessionRequest`; the UI also omits the supported seed, stance and observability.
- M104-01..03 (Low, still open): caller `cause` is persisted verbatim, `generatorUsable` is false without a live `generator_auto_transfer` asset, and pledge/lien notice ids are keyed by array length.
- Power settlement and lien authority live in `src/farmbench/engine/power-system.ts` and `src/farmbench/engine/lender.ts`; this report does not re-audit them.
