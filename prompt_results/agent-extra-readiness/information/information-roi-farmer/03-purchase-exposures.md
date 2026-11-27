# Stage 3 — Purchase exposures

## Question

Are `buy_sensor`, `subscribe`, `scout_field_visit` and `run_strip_trial` exposed, routed, and real cash debits under `--seed 1`?

## Intended contract (docs)

`lat.md/tool-plumbing.md#System tool groups` places `infoEconomyToolEntries` among the system tool groups. `lat.md/information-programs.md#Sensors and subscriptions` says sensors are installed and subscriptions started through purchases; `lat.md/precision-agronomy.md#Scouting`/`#Strip trials` say visits and trials cost cash and owner hours. `lat.md/tools.md#Tool registry` says `TOOL_REGISTRY` is assembled once from per-domain entries.

## What works

- All four tools are registered and phase `*`. The probe enumerated 403 tools and the exact 13 names from `infoEconomyToolEntries`, including the four purchases.
- Each invoked successfully through `invokeTool` on a fresh `--seed 1` session (field `F-001`, 40 acres, opening cash 10,000,000¢):

| Tool | Args used | Result | Cash debit | Debit site |
|---|---|---|---|---|
| `buy_sensor` | `sensor_id:'rain_gauge'`, `field_id:'F-001'` | `OK`, `SEN-rain_gauge-0-1-1` installed | 18,000¢ | `payCash` at `info-economy.ts#buy_sensor:332-338` |
| `subscribe` | `subscription_id:'agronomy_service'` | `OK`, expires year 1 day 1 | 42,000¢ | `payCash` at `info-economy.ts#subscribe:461-471` |
| `scout_field_visit` | `field_id:'F-001'`, `focus:'pest'` | `OK`, record `SCOUT-F-001-0-1-1` | 2,500¢ | `payCash` at `info-economy.ts#scout_field_visit:599-600` |
| `run_strip_trial` | `field_id:'F-001'`, corn, 2 reps | `OK`, trial `TRIAL-0-1-1` | 8,200¢ | `payCash` at `info-economy.ts#run_strip_trial:852-856` |

- Total debit **70,700¢**, matching the catalog prices (rain gauge 18,000; agronomy service 42,000; scouting 1,500 + 40×25 = 2,500; trial 5,000 + 40×2×40 = 8,200).
- The purchases also persist real state: one installed sensor on `state.sensors`, one active subscription in `extendedSystems.infoNetwork.subscriptionRecords`, one rich scouting record, one strip-trial record. These survive 364 day-advances to day 365.

## What is broken or missing for an AI agent

- **Numeric snake_case arguments are silently dropped.** Supplying `duration_years: 1` and `variety_a`/`variety_b` to `run_strip_trial` produced `durationYears: 2` (the default) and catalog-selected varieties. `TOOL_ARG_ALIASES` (`src/farmbench/tools/registry-types.ts:206`) maps string ids (`field_id`, `crop_id`) only; numeric keys have no alias and `normalizeToolArgKeys` (`:253`) only copies strings. The agent is charged for a 2-year trial it did not request.
- **No dry-run support.** `toolAcceptsDryRun`/`DRY_RUN_DOMAINS` (`lat.md/tool-domains.md#Dry run`) cover machinery, labor, markets and finance only, so an agent cannot preview a $707 purchase bundle before committing.
- **Owner-hour coupling is invisible up front.** Each tool checks `ownerHoursError` (`info-economy.ts:98-114`), but the advertised schemas do not expose `installOwnerHours`/`setupOwnerHours`, so an agent can hit `NO_OPERATOR` without warning late in a day.

## Fix

1. Extend `normalizeToolArgKeys` to alias numeric snake_case keys (`duration_years→durationYears`, `strip_acres→stripAcres`, `replicates` unchanged) by copying any non-undefined value, not only strings, and add the aliases to `TOOL_ARG_ALIASES`.
2. Add the `observe` domain to `DRY_RUN_DOMAINS` and wrap the four purchase tools with `withDryRun`, so `dry_run:true` previews cost and state effects without debiting.
3. Publish `costCents` and `ownerHours` in each purchase tool's advertised schema (reusing `catalogue()` at `info-economy.ts:117`) and include the computed amounts in the rejection data of `NO_OPERATOR`.

## Evidence citations

`src/farmbench/tools/registry/info-economy.ts#infoEconomyToolEntries:242`, `#buy_sensor:244-364`, `#subscribe:391-488`, `#scout_field_visit:519-628`, `#run_strip_trial:688-882`; `src/farmbench/tools/registry-types.ts#TOOL_ARG_ALIASES:206`, `#normalizeToolArgKeys:253`; `--seed 1` probe `paid.trace` purchases and `paid.purchases.trial` (`durationYears: 2`).
