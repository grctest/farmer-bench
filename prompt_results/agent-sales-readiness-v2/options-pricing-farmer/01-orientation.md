# 01 — Orientation

## Question

Can the agent see option contracts, strikes and expiries through an exposed tool before trading?

## Docs contract

- `lat.md/catalog-domains.md#Water, sensors, and contracts` — `catalog/options.ts#loadOptionsCatalog` loads the options table; strikes must be within `min_strike_cents..max_strike_cents`.
- `lat.md/enterprise-economics.md#Options and negotiation` — options price intrinsic plus sqrt-of-time; `get_option_contracts` is the read-only discovery surface (registered by `tools/registry/quotes.ts#quotesToolEntries`).
- `lat.md/tools.md` — read-only discovery and quote tools never create a second price authority; `observe.ts#buildObservation` also carries catalog-backed views.

## Source verify

- `src/farmbench/tools/registry/quotes.ts#getOptionContracts` (lines 213-278) reads `context.catalog.options.contracts`, accepts `cropId`/`crop`, and calls `quoteOptionPremiumCents` with `daysRemaining` (default 30).
- `src/farmbench/engine/observe.ts#buildObservation` emits `catalogues.optionsContracts` (lines 6434-6447), mapping the catalog's `id`, strike range, premium/margin bands and **calendar** expiry month/day.
- `src/farmbench/tools/registry/advanced-systems.ts#optionsTool` (`get_options`) reports open positions, with `enablingTool: 'settle_option'`.
- `src/farmbench/engine/observe-alerts.ts#namedDeadlines` (lines 874-884) adds an option expiry deadline naming `settle_option`.
- Live availability: `availableToolsForState` exposes all four option tools at phase `'*'` (probe `OPENING`).

## Probe evidence (`seed: '1'`)

- `OPENING.optionTools` = `["get_option_contracts","get_options","open_option","settle_option"]`.
- `CONTRACTS_NO_ARGS` returns the four catalog rows keyed by id/kind/underlying, with `strike = min_strike_cents` (400, 400, 900, 450), `catalogFloor` (16, 16, 45, 18), and calendar expiry `[11,20]`, `[11,20]`, `[10,20]`, `[6,20]`. `quotedPremiumCentsPerUnit` equals the catalog floor in every row because no underlying price is resolved.
- `CONTRACTS_ARG_TRY`:
  - `{cropId: 'corn'}` → `VALIDATION_ERROR` ("must NOT have additional properties")
  - `{crop: 'corn'}` → `VALIDATION_ERROR`
  - `{crop_id: 'corn'}` → `VALIDATION_ERROR`
  - `{contract_id: 'opt-corn-call-dec'}` → `OK`, four rows unchanged
  - `{days: 30}` → `OK`, four rows unchanged
- `OBSERVATION_ORIENTATION.hasOptionContracts` = 4 (the `catalogues.optionsContracts` block is visible in `get_observation`).
- `OPENING.cornDecExpiryRunDay` = 265, while `get_option_contracts` returns only calendar expiry `[11, 20]`; the resolved run-day series is discoverable only after trading (probe `OPEN_LONG.listedSeries` = `{expiresYearIndex: 0, expiresDay: 265}`).

## Verdict

**Partially working.** The agent can see the legal contracts, strike bounds, premium/margin percentages and calendar expiry through `get_option_contracts` and `observation.catalogues.optionsContracts`, and all four option tools are exposed before trading. However, the live intrinsic-plus-time quote and the resolved run-day expiry cannot be obtained without calling `open_option` and mutating state (F-01). The only pre-trade "quote" is the flat catalog floor, and the accepted `contract_id`/`days` arguments have no effect.

## Fix

- F-01: register `cropId`/`crop`/`crop_id` and `daysRemaining` (and optionally `strikeCentsPerUnit`) in the `get_option_contracts` schema, default the crop from `contract.underlying_crop_id`, derive `daysRemaining` from `optionContractExpirySeries`, and include `expiresYearIndex` plus the resolved run-day `expiresDay` and `listedSeries` in the response.
- Align the response's `quoting` fields with the entry point: pre-trade quote should be reproducible from `get_option_contracts` and equal to the premium `open_option` will charge.
