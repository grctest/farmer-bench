# Verification - method and limits

## What was done

- Read every non-test Markdown file directly under `lat.md/` (58 files), plus root `README.md` and `CHANGELOG.md`. `lat.md/tests/**`, `lat.md/.cache/**`, `plans/` and `deferred/` were not read.
- Traced the feed-hazard loop from `TOOL_REGISTRY` through `availableToolsForState`, the generated provider schema (`fallbackArgKeysFor`/`toolArgSchema`), `validateToolArgs`/`normalizeToolArgKeys`, the `manage_livestock`, `manage_storage`, `mix_tmr` and `get_storage_status` handlers, the engine mutations (`assessFeedHazard`, `feedSafetyAssay`, `feedHazard`, `feedHazardHealthFactor`, `herdSufficiency`, `settleMortality`), the Night callers (`advanceHerdForTick`, `createMarketSystem`, `applyCoStoredRiskIndexesNight`), the observation paths (`buildObservation`, `feedHazard` view), and the ledger/NAV seams (`postLedgerEntry`, `computeNav`, `CHART_OF_ACCOUNTS`).
- Searched for callers of every named helper in section 4 of the prompt and distinguished live callers from pure/advisory helpers.

## What was not done (environment and rules limits)

- No `bun test`, no full check chain, no `lat check` (operator rules forbid the full chain in this batch).
- No app run, dispatcher probe, scripted year, or live model provider. Runtime behaviour is **not re-probed**; no claim here is `runtime-probed`.
- No fixed seed was set, because no run was executed. Seed/ruleset/opening/horizon are recorded in `README.md` for reproducibility of any future probe (ruleset `realism_v1`, canonical `standard` opening, 365-day horizon).
- No EIO or other mount error was encountered on any path read.

## Evidence classes

- **source-verified**: derived from reading the current source symbols cited in each document.
- **committed-artifact**: not used in this audit (no committed artifact was relied on as current proof).
- **runtime-probed**: none.
- **historical**: prior audit IDs (F1-F4) were treated as leads only and re-checked in source; their status is recorded in the README re-audit guard.

## Independent recomputation

- NAV/inventory: confirmed that `computeNav` prices physical inventory lots and herd feed reserves (`scoring.ts#collectRawSums`), not the ledger `inventory` account - this is why FH-8 is a bookkeeping finding, not a score mint.
- Chart of accounts: confirmed `inventory` is an asset and `feed` an expense (`ledger.ts#CHART_OF_ACCOUNTS`), which is the basis for the FH-8 direction claim.
- Product ids: scanned every `products/*.json` id; none equals the four ingredient names in `feedHazard`, which is the basis for FH-2's root cause.
