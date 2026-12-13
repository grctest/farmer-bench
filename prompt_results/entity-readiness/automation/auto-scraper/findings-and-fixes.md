# Findings and fixes - auto scraper (`auto_scraper`)

Source-only audit. No runtime probe, no fixed-seed run. Severity counts: **Critical 0 / High 1 / Medium 4 / Low 6**.

## AS-H1 (High) - The scraper destroys 40% of the herd manure pool with no destination or benefit

- Evidence class: source-verified.
- Where: `src/farmbench/engine/automation-effects.ts#autoScraping` (339-366), mutation at 349-358.
- Why: `herd.manureKg` is the single herd manure pool (`src/farmbench/engine/manure-storage.ts#herdManureKg`, 392-400) that feeds storage (`advanceManureStorageNight`, 558-566, via `manureReconciliation().fillKg`, 444-461), field nutrient application (`src/farmbench/tools/registry/manure.ts:255-278`) and paid removal (`src/farmbench/tools/livestock/registry-livestock.ts:3095+`). Multiplying by 0.6 removes 40% permanently: no storage credit, no mass-ledger entry, no `removeManureFromPool` call, and no modeled hygiene/health benefit to offset it. Because `manureStorageLastHerdKg` is the previous Night's snapshot (696), the cut can also stall the storage fill until the pool regrows.
- Fix: in `autoScraping`, move the scraped share through the existing seam (`removeManureFromPool` + a storage/mass-ledger credit or documented pit), keep the last-herd snapshot reconciled, and/or implement the housing-hygiene benefit the asset is meant to buy.
- Positive regression: pool 100 kg with storage headroom -> pool 60 kg, storage +40 kg, mass ledger balanced (or bedding/health improves at the same pool level).
- Negative regression: no storage facility -> pool unchanged plus a note naming the enabling tool, instead of silent deletion.

## AS-M1 (Medium) - Service re-bills the full annual maintenance per wear cycle

- Evidence class: source-verified.
- Where: `src/farmbench/engine/automation-assets.ts#serviceAutomationAsset` (530-571), cost 539-540; annual charge (469-527).
- Why: ~100-night wear cycle -> ~3.65 repairs/yr at 240,000 plus the 240,000 annual charge: ~1.12M/yr against the advertised 240,000.
- Fix: pro-rate the repair to condition restored or fold one repair into the annual fee.
- Positive regression: two repairs in one year cost less than 2x the annual fee while the annual charge posts once.
- Negative regression: a worn asset repaired once is at 100 and the year stamp blocks a second annual charge.

## AS-M2 (Medium) - Labour saving credited and upkeep charged for worn or unbound assets

- Evidence class: source-verified.
- Where: `automation-assets.ts#automationLabourHoursForState` (431-459); `automation.ts#chargeAutomationLabourNight` (231-274); `scheduler/capacity.ts#overheadReserveHoursForState` (533-565).
- Why: a worn or rule-unbound scraper still yields 1 h saved / 0.25 h required, reducing the reserve while charging 450 c/night.
- Fix: filter to `conditionPct > 0` and `boundAssetIdsForRules(state)` for both credit and charge.
- Positive regression: worn/unbound -> `netHoursSavedPerDay: 0`, no upkeep posting, reserve unchanged.
- Negative regression: serviced, bound scraper -> 1/0.25 h and reserve reduced by 0.75 h.

## AS-M3 (Medium) - Provider schemas hide handler arguments

- Evidence class: source-verified.
- Where: `buy_automation` reads `linkedId` (`tools/registry/operations.ts:688`); `set_automation` reads `assetId` (462); `mutationToolArgKeys` (`tools/registry.ts:347-368`) drops both.
- Why: the shared `overnight_work_continuation` rule kind needs `assetId` to disambiguate a scraper from a dryer or egg collector, yet the key is not in the provider schema. Both are accepted by the broad validation schema.
- Fix: name the keys in the descriptions or hand-write the schemas; add `reason`/`enablingTool` to the purchase rejection.
- Positive regression: `exportToolSchemas()` contains `linkedId` for `buy_automation` and `assetId` for `set_automation`.
- Negative regression: an invalid purchase still posts nothing.

## AS-M4 (Medium) - `report_grid_outage` advertises/reads arguments the boundary rejects

- Evidence class: source-verified.
- Where: `operations.ts:834-871`; `power-system.ts#reportGridOutage` (248-327); `registry.ts#validationSchemaFor` (242-261).
- Why: `cause`/`extend` are not in the closed validation key set and `days` is filtered from the provider schema, so `extend=true` is unreachable.
- Fix: declare the keys (or an explicit schema) or delete the dead reads and the advertised sentence.
- Positive regression: `{days:2}` then `{extend:true, days:5}` keeps the cause and the larger count.
- Negative regression: `{days:0}` is refused without state change.

## Low findings

| ID | Finding | Where | Fix | Positive / negative regression |
|---|---|---|---|---|
| AS-L1 | Advisory has no `enablingTool` and conflates buy/service | `automation.ts:702-710` | Attach the tool, distinguish worn from herd mismatch | Advisory names a tool / valid binding executes |
| AS-L2 | `get_automation_status` omits last execution | `operations.ts:779-829` vs 929-930 | Publish `lastAutomationNight` | Advisory Night visible / successful Night shows wear |
| AS-L3 | Worn-out notice maps to `buy_automation`, which refuses a duplicate | `observe-alerts.ts:3811` | Map to `service_automation` | Worn notice resolves to service |
| AS-L4 | Sale leaves the bound rule pointing at a removed asset | `automation-assets.ts:573-640` | Cancel/disable rules on sale | No repeated advisory after sale |
| AS-L5 | Engine service lacks the 100%-condition guard | `automation-assets.ts:530-571` vs `operations.ts:758-764` | Move the guard into the engine | Direct call at 100% refuses / worn repairs |
| AS-L6 | Unlinked scraper cleans every herd and no tool explains the scope | `automation-effects.ts:81-90,343-346` | Document the scope or require `linkedId` | Scope shown / linked scraper stays scoped |

## Previously noted items checked

- A-F1 (empty/partial provider schema): the schemas are closed and generated, but the `linkedId`/`assetId` gap survives (AS-M3).
- A-F2 (worn-out alert told the agent to buy): the alert itself now names `service_automation` (`automation-assets.ts:814,823`); the separate notice-code map still says `buy_automation` (AS-L3).
- A-F3 (no resale): resolved by `sell_automation` (`operations.ts:721-741`).
- The "test-only callers" suspicion is refuted (stage 9).
