# Stage 1 — Identity and terms

**Scope.** The instrument is the single `option position` entity (`Option`, a purchased option with
premium and exercise decision). Terms must be catalog/state-derived (`optionPremiumCentsPerUnit`,
default volatility 20, catalog floor) and exposed by `get_options` with state-derived values; a
caller-supplied rate, price, premium or deadline is a finding.

**Outcome:** exposed and state-derived; caller price/premium/volatility/expiry are refused or
ignored. One High term defect: the mark/time value does not reconcile to the quoted premium (F-01).

## Evidence matrix

| Property | Source evidence | Result | Evidence class |
|---|---|---|---|
| Persisted identity | `src/farmbench/engine/state/advanced-systems-state.ts#OptionsPositionState` (`id`, `contractId`, `underlyingCropId`, `kind`, `side`, `quantity`, `unit`, `strikeCentsPerUnit`, `premiumCentsPerUnit`, dates, `status`, `marginCents?`, `realizedCents?`) | present | source-verified |
| Catalog contracts | `src/farmbench/catalog/data/options/contracts.json` (4 contracts, strikes 400–1600¢, `premium_pct` 4–5, `margin_pct` 15–18, expiry month/day) | catalog-owned | source-verified |
| Catalog floor | `src/farmbench/engine/options.ts#optionCatalogPremiumCentsPerUnit` = `max(1, round(strike × premium_pct / 100))` | catalog/state-derived | source-verified |
| Volatility default | `src/farmbench/engine/options.ts#quoteOptionPremiumCents` (`input.volatilityPct ?? 20`), `optionTimeValueCents(..., volatilityPct = 20)` | published constant 20 | source-verified |
| Live quote | `src/farmbench/engine/options.ts#quoteOptionPremiumCents` — intrinsic at engine close + sqrt-of-time, floored at the catalog rate, × `standingPriceFactor` | state-derived | source-verified |
| Premium surface | `src/farmbench/engine/options.ts#optionPremiumCentsPerUnit` (2-arg floor×standing; 5-arg routes to quote) | state-derived | source-verified |
| Position read | `src/farmbench/tools/registry/advanced-systems.ts#get_options` — spreads the persisted position and adds live intrinsic, mark, `catalogPremiumCentsPerUnit`, `maintenanceMarginPct`, `marginCallCents`, `enablingTool` | state-derived | source-verified |
| Contract read | `src/farmbench/tools/registry/quotes.ts#get_option_contracts` — catalog rows with strike range, `catalogFloorCentsPerUnit`, `quotedPremiumCentsPerUnit`, expiry | state-derived (but see F-03) | source-verified |
| Expiry term | `src/farmbench/engine/options.ts#optionContractExpirySeries` — catalog month/day resolved into the crop year (rolled forward once passed) | engine term, not caller term | source-verified |
| Caller price rejection | `open_option` never reads a caller underlying price; `IGNORED_SALE_PRICE_ARGS` includes `underlyingPriceCents`, `priceCents`, `premiumCents`, `premiumCentsPerUnit`; `volatilityPct`/`exercise`/`floorPriceCentsPerUnit` echoed in `ignoredArgs` | caller-proof | source-verified |
| Caller expiry | `open_option` validates `expiresYearIndex <= series.expiresYearIndex` and caps to the series; unlisted expiry → `VALIDATION_ERROR` with `allowedSeries` | caller-proof | source-verified |
| Mark / time value | `src/farmbench/engine/options.ts#optionTimeValueCents` scales the **whole stored premium** (including intrinsic) by `volatilityPct/100`; `#optionMarkValueCents` = intrinsic + that | **defect F-01** | source-verified |

## Complete trace — terms and quotes

- **Public tools / actions:** `get_options` (`domain: 'options'`, `action: 'get_positions'`,
  `phase: '*'`, read-only, registered once at `advancedSystemsToolEntries` order 111);
  `get_option_contracts` (`domain: 'markets'`, `action: 'get_option_contracts'`, `phase: '*'`,
  read-only, `quotesToolEntries` order 74.4).
- **Schema:** `get_options` has no hand-written schema → registry generates the closed fallback from
  `fallbackArgKeysFor('get_options')` (`input-schema-fallbacks.ts`), `additionalProperties: false`.
  `get_option_contracts` likewise has no hand-written schema and receives the fallback surface that
  includes `cropId`, `strikeCentsPerUnit`, `daysRemaining`.
- **Registration / availability:** both are admitted by `isAgentAdmitted` (not `placeholder`,
  `agentSafe !== false`); `availableToolsForState` keeps them in every phase because they carry no
  `prerequisite`/`available` predicate; `activeDomains` does not need to include `options`.
- **Handler → engine:** `get_options` → `marketPrice` + `optionIntrinsicValueCents`,
  `optionMarkValueCents`, `optionCatalogPremiumCentsPerUnit`, `optionMaintenanceMarginPct`,
  `optionMarginCallCents`; `get_option_contracts` → `optionCatalogPremiumCentsPerUnit`,
  `quoteOptionPremiumCents`.
- **Persisted state / invariants:** none mutated by either read; `assertOptionsPosition` (invariants)
  requires a valid contract/kind/side, positive finite quantity, integer strike and premium, valid
  dates and `expires >= opened`.
- **Observation / alerts:** both calls are `phase: '*'` read tools; `buildObservation` also carries
  the `marketPositions.options` slice (stage 7).

## Findings relevant to this stage

- **F-01 (High)** — the mark-to-market and `optionTimeValueCents` value do not reconcile with the
  quoted premium at entry (see `findings-and-fixes.md`).
- **F-03 (Low)** — `get_option_contracts` quotes at neutral standing and 30 days remaining.
- **F-06 (Low)** — `contract_size` is published but unused.

## Status

- Evidence class: `source-verified` only; runtime not re-probed.
- Outcome: **partially functional** — terms are catalog/state-derived and caller-proof; the
  mark-value term is wrong (F-01).
