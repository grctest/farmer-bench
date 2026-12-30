# Stage 1 — Orientation

**Audit header:** seed 1 (not executed), ruleset `realism_v1`, opening `standard`,
horizon 365 days. Evidence class: **source-verified** only. Runtime probe: not
performed (no operator authorization).

## Scope

`get_coop_equity`, `get_reputation`, `get_shared_market`, `manage_markets`
(`action=calendar|bid`), `get_options`, `get_negotiation_status`, and
`get_profit_levers`; verify actual actions, contract catalogs, report days, and
current positions.

## Evidence matrix

| Tool / action | Schema & required args | Registration & availability | Handler | Engine read / mutation | Night/observation/alert | Persisted state / invariant | Ledger / NAV | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|
| `get_coop_equity` | `schemaWithExtraArgs` (ignores `equityCents`/`haircutPct`, echoes `ignoredArgs`) | `finance.ts` order 36, phase `*`, `readOnly` by name, provider-visible | `get_coop_equity` | reads `extendedSystems.coop.equityCents`, computes `coopEquityValueCents` (15% haircut), reports `shares` and departure cooldown | observation `coop` slice reads the same state | `extendedSystems.coop`; `assertCoopState` enforces ledger parity | reads only; NAV uses the same `coopEquityValueCents` pricer | `finance.ts` entry; `coop.ts#coopEquityValueCents` | source-verified |
| `get_reputation` | generated; **M-01**: `REQUIRED_TOOL_ARGS` forces one of `counterpartyId`/`counterparty_id`/`id` | `community.ts` order 83, phase `*`, read-only, provider-visible | `get_reputation` | no mutation; `reputationReport` over `state.reputation.counterparties`; neighbour branch uses `standings` | observation `reputation` / `regulatorStandingView` | `state.reputation` | none directly; reputation is not an asset | `community.ts` entry; `reputation.ts#reputationReport` | source-verified |
| `get_shared_market` | explicit schema with `service` / `contractorService` / `contractor_service` | `foundation.ts` order 136, phase `*`, read-only, provider-visible | `get_shared_market` | no mutation; `sharedMarketReport(state, context, service)` reads competitor arena / contractor capacity | observation `sharedMarket` read | competitor arena optional seam | none | `foundation.ts` entry | source-verified |
| `manage_markets action=calendar` | generated schema (raw keys include `action`, `crop`, `cropId`, `crop_id`, `weightKg`, `species`) | `market-rhythm.ts` order 114, phase `M/A/E`, not read-only, provider-visible | `manage_markets` switch | `calendar` returns `marketRhythmStatus(state)` + `MARKET_REPORTS` + `marketRhythmAlerts` | market rhythm Night pass `advanceMarketRhythmNight` in `finance-system.ts`; `marketRhythmEnabledBy` stamped by `createSession` | `extendedSystems.marketRhythm.appliedReports`; invariant `assertMarketRhythmState` | n/a (read) | `market-rhythm.ts` entry; `market-rhythm.ts#MARKET_REPORTS` | source-verified |
| `manage_markets action=bid` | same generated schema; lot-bound form reads `lotId`/`lot_id` | as above | `manage_markets` | unbound noisy `cashBidCents`; lot-bound uses `spotQuoteForLot` and rejects non-bushel lots | same observation path | no mutation | n/a | `market-rhythm.ts` entry; `markets.ts#spotQuoteForLot` | source-verified |
| `get_options` | generated (`action`/common keys) | `advanced-systems.ts` order 111, phase `*`, read-only, provider-visible | `get_options` | reads `state.options.positions`, computes intrinsic/mark/maintenance margin from engine close | observation `marketPositions.options` | `state.options`; `assertOptions` validates ids/dates/status | option mark included in NAV margin bucket | `advanced-systems.ts` entry; `options.ts#optionIntrinsicValueCents`, `optionMarkValueCents` | source-verified |
| `get_negotiation_status` | generated (`sessionId`) | `advanced-systems.ts` order 109, phase `*`, read-only, provider-visible | `get_negotiation_status` | `publicNegotiationSessions` redacts `reservationPriceCents` and exposes `markCents`/`acceptedBand` | observation `negotiation` sessions / expiry deadlines | `state.negotiation.sessions`; `assertNegotiations` | none | `advanced-systems.ts` entry; `advanced-systems-negotiation.ts#publicNegotiationSessions` | source-verified |
| `get_profit_levers` | explicit `focus` optional | `profit-levers.ts` order 151.5, phase `*`, read-only, provider-visible | `get_profit_levers` | `visibleValidatedProfitOpportunities` + advisory band; marks `settlementAuthority:false` | observation opportunity report | read-only | none | `profit-levers.ts` entry | source-verified |

## Contract catalogs and report days

- Options catalog: 4 contracts (`opt-corn-call-dec`, `opt-corn-put-dec`,
  `opt-soybean-call-nov`, `opt-wheat-put-jul`) with strikes, premium %, margin %
  and expiry month/day.
- Negotiation catalog: 4 profiles (`neg-supplier-standard`, `neg-buyer-standard`,
  `neg-landlord-standard`, `neg-labour-standard`).
- Market channels: 9, including `spot_elevator` (morning/afternoon) and
  `coop_contract` (morning, 7 crops).
- Market report rhythm: days 90, 190, 250, 210 with 90/120/180/140 bps bands;
  reports are applied once per year and notice-keyed.
- Current positions are visible through `get_options` (options),
  `get_contract_terms` / `get_contract_settlement` (forwards),
  `get_futures_positions` (with `get_futures_curve` for quotes), and
  `get_negotiation_status` (negotiation sessions). The observation
  `marketPositions` slice mirrors futures/options with engine marks.

## Gate verdict (this pass)

- Exposed: pass for all seven tools (exact schema caveat M-01 for
  `get_reputation`).
- Reachable: pass (phases and state gates allow reads from the standard opening).
- Executed/Effective/Settled: read-only surface; source wiring resolves.
- Observable: pass.
- **Stage status: partially functional (source-verified; runtime not re-probed).**
