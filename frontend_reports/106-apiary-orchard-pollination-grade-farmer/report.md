# The apiary-to-orchard pollination-grade farmer

## Verdict
**Playable with manual fallback.** Perennial-block, colony and pollination-contract tools all exist in the dispatcher, but Guided Farm offers neither bee nor orchard actions and the farm board shows no colonies, so the whole pollination seam is Manual-only.

## Player loop
Establish a perennial fruit block and track its years to bearing, keep colonies healthy, sign a pollination contract that reserves hives for a bloom window, place real colonies on the block during bloom, avoid spraying while hives are present, harvest and grade the fruit, settle the apiary fee, and confirm both enterprises appear once in NAV.

## Required actions
- Orchard: `establish_perennial_block`, `get_perennial_status`, `prune_perennial_block`, `thin_perennial_fruit`, `harvest_perennial_block`, `sell_perennial_fruit`.
- Apiary: `manage_bees` (establish, place, feed, treat, requeen, split, offers, accept_contract, inspect_contracts), `assess_hive_siting`, `get_apiary_quality`, `get_bee_treatment_guard`.
- Bloom and weather: `get_weather_forecast`, `get_field_microclimate`, `get_drift_risk`, `spray_field`.
- Contract and sale: `manage_bees` (`offers`, `accept_contract`, `inspect_contracts`), `get_market_prices`, `sell_perennial_fruit`.
- Clock and reads: `get_field_status`, `get_observation`, `end_phase`, `advance_one_day`.

## UX coverage
| Action | Guided Farm | Manual | AI | Gap |
|---|---|---|---|---|
| Establish/manage orchard block | No | Yes - field picker works for block establishment | Generic run only | No orchard card or bearing countdown |
| Establish/place colonies | No | Yes - colony ids are not in entity options | No | No hive list or placement map |
| Pollination contract | No | Yes - contract ids typed manually | No | No bloom window, hive count or fee preview |
| Bloom-window awareness | Partial - weather HUD only | Partial - weather card and apiary quality | No | No bloom calendar or overlap warning |
| Spray/no-breach | Yes - Spray field | Yes | Generic run only | Breach consequence not shown before spraying |
| Harvest and grade fruit | Partial - Harvest field; raw crop sale redirects | Yes | Generic run only | No grade/lot readout in Guided |
| Fee settlement and NAV | No | Partial - Inbox only | No | No apiary/ orchard NAV split |
| Advance | Yes | Yes | Yes | None |

## Critical gaps
- No apiary surface: colonies, hive placement, contracts, standing and honey grade are invisible in Guided and only summarized in Manual's holdings as a generic species total.
- No orchard surface: bearing status, block age and perennial inventory are not shown, so the player cannot plan around years-to-bearing.
- Contract ids and colony ids have no entity pickers; the player must copy them from Inbox output.
- The bloom window is not displayed next to the contract or the spray action, so a bloom-spray breach is only discovered from an alert or a lower grade.
- No seed or opening-scenario choice, no stance/observability control, and no way to record the orchard's bearing status at session start.
- The AI cockpit cannot be configured with this strategy or scenario; it runs a generic season and streams logs.

## Recommended UX
- Add an **Apiary** card: colonies with health, queen state, mite load, placement, contract status, reserved hives, honey grade and a Place/Contract/Harvest action set.
- Add an **Orchard** card: block age, years to bearing, bloom window, chill/GDD progress, and prune/thin/harvest buttons.
- Show bloom overlap and hive coverage directly on the pollination contract form, and warn in the Spray dialog when hives are on the field.
- Extend entity options with colony, contract and block ids; add apiary and perennial lots to Holdings.
- Add seed/scenario/stance fields to session creation, and a strategy prompt plus scenario selector to the AI cockpit.

## Priority
P2 - a specialist seam with existing tools; a hive card and a bearing countdown would make it playable, but the 365-day bearing limit is a core question.

## Acceptance script
1. Start a Manual session, establish a perennial block, and confirm `get_perennial_status` reports age and years to bearing.
2. Establish colonies and place them on the block; confirm placement and effective hives in `get_apiary_quality`.
3. Sign a pollination contract with a hive count and bloom window; confirm reserved colonies and the booking fee.
4. Spray the block during bloom and confirm the breach is reported; compare the fruit grade after harvest with a no-spray block.
5. Harvest and sell the fruit; settle the apiary fee and confirm both values appear once in NAV.
6. Open Guided Farm and document that no bee or orchard action exists there.

## Core dependencies (out of scope)
- F106-01 (Medium, still open): standard apple/grape/peach/cherry blocks cannot bear inside 365 days (3-5 year bearing age; strawberry provisional), which can make the orchard leg impossible in a one-year horizon.
- F106-02 (Medium, still open): a bloom-spray breach never docks fruit grade.
- Opening-scenario selection is absent from `createRun`/`CreateSessionRequest`; the UI also omits seed, stance and observability.
- Pollination attribution, contract settlement and graded-lot NAV live in `src/farmbench/engine/bees.ts`, `apiary-gates.ts`, `crop-completion-harvest.ts` and `scoring.ts`; this report does not re-audit them.
