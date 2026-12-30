# Stage 2 — Opening and eligibility

**Scope.** The opening tool must check the published eligibility and capacity gates, charge or
credit cash once, record the position with a unique id and dates, and a rejected opening must post
nothing.

**Outcome:** functional in source. `open_option` validates, prices and posts exactly one premium
leg (+ margin leg for a short) and one fee, with a unique id, and every rejection returns the input
state untouched.

## Evidence matrix

| Property | Source evidence | Result | Evidence class |
|---|---|---|---|
| Tool exposure | `src/farmbench/tools/registry/advanced-systems.ts#open_option` (order 121, domain `options`, action `open`, `phase: '*'`), registered once via `advancedSystemsToolEntries` | exactly one entry, provider-visible | source-verified |
| Schema | `inputSchema: schemaWithExtraArgs('open_option', 'options', { floorPriceCentsPerUnit })` merged over `fallbackArgKeysFor('open_option')`; closed (`additionalProperties: false`) | admits `contractId`/`contract_id`, `side`, `quantity`, `strikeCentsPerUnit`, `positionId`, `expiresYearIndex`, `expiresDay`, `volatilityPct`, `exercise`, `underlyingPriceCents`, `floorPriceCentsPerUnit` | source-verified |
| Required args | `src/farmbench/tools/registry.ts#REQUIRED_TOOL_ARGS.open_option` = `[['contractId','contract_id'], ['quantity'], ['strikeCentsPerUnit']]` | boundary rejects an empty call | source-verified |
| Eligibility — contract | handler looks up `context.catalog.options.contracts`; unknown → `UNKNOWN_CONTRACT` | fail closed | source-verified |
| Eligibility — side/strike/quantity | `side` defaults `'long'`, rejects other labels; `validateStrike` (safe integer within `min_strike_cents..max_strike_cents`); `requirePositiveQuantity` (positive safe integer) | fail closed | source-verified |
| Eligibility — expiry | `optionContractExpirySeries` → listed series; caller may shorten only; outside series → `VALIDATION_ERROR` | fail closed | source-verified |
| Eligibility — cash | `if (state.finance.cashCents + cashDeltaCents − feeCents < 0) return INSUFFICIENT_FUNDS` with `enablingTool: 'borrow_operating_line'` | fail closed, non-destructive | source-verified |
| Unique id | caller-supplied id checked for collision across options+futures (`takenPositionIds`); else `OPT-<year>-<day>-<nextMonotonicSequence>` | monotonic, never reused | source-verified |
| Cash posting | long: `marketing` debit / `cash` credit `premiumCents`; short: `cash` debit / `marketing` credit `premiumCents` then `margin` debit / `cash` credit `marginCents`; one `postExchangeFee` with once-key `option-exchange-fee:<id>:open` | once, balanced | source-verified |
| Rejection posts nothing | every early return passes the original `state` | non-destructive | source-verified |
| Desk mutation | adds the `OptionsPositionState` row and stamps `options.lastTradeYearIndex/lastTradeDay`; recomputes `finance.cashCents` from the ledger | persisted | source-verified |
| Invariants | `src/farmbench/engine/state/invariants-advanced-systems.ts#assertOptionsPosition`; `assertLedgerBalanced` via the ledger | enforced on validated ticks | source-verified |
| Observation | `open_option` returns `position`, `premiumCents`, `marginCents`, `feeCents`, `underlyingPriceCents`, `daysRemaining`, `listedSeries`, `priceSource: 'engine_close'`, `ignoredArgs` | disclosed | source-verified |

## Complete trace — opening

- **Public tool/action:** `open_option` — `domain: 'options'`, `action: 'open'`, `phase: '*'`,
  `readOnly` not set. **Available:** every phase; no `prerequisite`, no `available` predicate.
- **Validation pipeline:** `validateToolArgs` compiles the closed schema (AJV); handler reads only
  normalised keys (`normalizeToolArgKeys` maps `contract_id`→`contractId` etc.). Required-argument
  alternatives are injected by `withDeclaredRequiredArgs`.
- **Handler → engine mutation:** `advanced-systems.ts#openOptionTool` → calls
  `options.ts#openOptionPosition` (`requirePositiveQuantity` → `validateStrike` →
  `optionContractExpirySeries` → `optionPremiumCentsPerUnit` → `optionMarginCents`), then
  `postLedgerEntry` × 2/3 and `postExchangeFee`, then returns the new `FarmState` with
  `finance.cashCents = accountBalanceCents(ledger, 'cash')`.
- **Caller-controlled economics:** the handler reads the underlying from
  `marketPrice(state.market, contract.underlying_crop_id)` — never from the caller; volatility is not
  passed (default 20); standing is read from state (`getReputationScore(state, COUNTERPARTY.processor)`).
  A caller-supplied `underlyingPriceCents`/`priceCents`/`premiumCents`/`volatilityPct`/`exercise` is
  echoed in `ignoredArgs` (or rejected at the boundary).
- **Persisted state:** `state.options.positions` and `state.options.lastTradeYearIndex/Day`,
  `state.ledger`, `state.finance.cashCents`.
- **Observation / enabling tool:** response includes `position` and `listedSeries`; the position is
  visible from `get_options` and `buildObservation.marketPositions.options` on the next read.

## Findings relevant to this stage

- None blocking. **F-04 (Low)** — `quantity`/`strikeCentsPerUnit` are untyped numbers at the
  boundary; a fractional quantity is rejected inside the handler (`VALIDATION_ERROR`), not the
  schema. **F-05 (Low)** — `floorPriceCentsPerUnit` is echoed only.

## Status

- Evidence class: `source-verified` only; runtime not re-probed.
- Outcome: **fully functional** at the source level for opening and eligibility.
