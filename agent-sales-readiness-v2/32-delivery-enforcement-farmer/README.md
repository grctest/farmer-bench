# Delivery enforcement farmer — agentic readiness audit (v2)

This folder audits whether an agent playing the **delivery-required spot-sale** strategy can make cash settlement depend on a completed booking and haul over a full 365-day season through FarmBench's public tool surface. The agent runs one default `--seed 1` season and one with enforcement enabled, calls `sell_spot` in each, tries to settle without a booking, and expects a rejection naming the enabling logistics tool. It uses no forwards, auctions or direct channels. Findings were re-derived from **current** source; v1 gaps now fixed are listed in [findings-and-fixes.md](findings-and-fixes.md#resolved-since-v1).

## Scope and method

- Grounded in `README.md` and [[lat.md/events-markets]], [[lat.md/marketing-channels]], [[lat.md/compliance-trade]], [[lat.md/validity]], [[lat.md/validity-evidence]], [[lat.md/catalog-domains]], [[lat.md/tool-catalog]], [[lat.md/tool-domains]], [[lat.md/agent-readiness]], [[lat.md/simulation]].
- Traced `deliveryEnforcementEnabled`, both `sell_spot` branches, `schedule_delivery`, `haul_load`, `settle_elevator`, caller-price rejection, observation and the committed baseline across `src/` and `tests/`.
- One fixed-seed (`--seed 1`) CLI probe was attempted and failed three times with injected I/O errors; no runtime result is fabricated. No live model provider was used. See F-08.

## Verdict

**Partially ready.** The `DELIVERY_REQUIRED` branch and booking dependency are live and caller prices are rejected, but **a plain `--seed 1` run still settles direct**: the engine predicate now defaults to true for `standard`, yet `sell_spot` applies a *local* no-haul-infrastructure opt-out, and a caller can still pass `enforceDelivery:false` to defeat the gate.

## Document index

| Stage | Document | One-line status |
|---|---|---|
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Lots and offers are readable; enforcement setting and buyer delivery requirement are absent from observation. |
| 2. Flag source | [stage-2-flag-source.md](stage-2-flag-source.md) | Engine defaults `standard` to enforced, but no stored run-level flag exists and `sell_spot` locally opts out. |
| 3. Sell branches | [stage-3-sell-branches.md](stage-3-sell-branches.md) | Both `DELIVERY_REQUIRED` and `DELIVERY_DEFERRED` branches exist and route correctly when enforcement is reached. |
| 4. Booking dependency | [stage-4-booking-dependency.md](stage-4-booking-dependency.md) | Enforced sale refuses to settle until the lot is at the elevator; enabling tool is named. |
| 5. Settlement path | [stage-5-settlement-path.md](stage-5-settlement-path.md) | Cash posts at the delivered lot and caller quotes are rejected; the no-lot calculator remains a no-op. |
| 6. Default-run probe | [stage-6-default-run-probe.md](stage-6-default-run-probe.md) | Default run silently settles direct through the local opt-out; runtime probe unavailable. |
| 7. Evidence | [stage-7-evidence.md](stage-7-evidence.md) | Standing is observable at settlement, but no cross-run cash/receivable/standing artifact exists. |
| 8. Settlement and evidence | [stage-8-settlement-and-evidence.md](stage-8-settlement-and-evidence.md) | Real cash settlement exists; no enforced-year counterfactual and prose baseline drifts from JSON. |
| Findings | [findings-and-fixes.md](findings-and-fixes.md) | F-01…F-09, severity-ranked, plus verified fixes and recommended order. |

## Cross-cutting facts

- `deliveryEnforcementEnabled` (`src/farmbench/engine/market-system.ts:69-102`) returns `true` for `configId === 'standard'` (`:79`), honours an explicit `false` (`:76`) and otherwise checks opt-in keys (`:81-101`); [[lat.md/events-markets#Markets and prices]] still describes enforcement as opt-in.
- `sell_spot` (`src/farmbench/tools/registry/markets-tool-sell-spot.ts:103-673`) computes `noHaulInfrastructure` via `hasDeliveryOptIn` (`:63-94`) and forces `enforceDelivery = false` locally (`:173-184`), with a source comment acknowledging the engine seam is not yet honoured (`:50-62`).
- The enforcement result is exposed on `haul_load` and `settle_elevator` via `effectiveDeliveryEnforcement` (`src/farmbench/tools/registry/logistics.ts:126-132,692-695,1292-1295`), which is escalate-only — unlike `sell_spot`'s raw override path.
- Caller prices are rejected with `CALLER_PRICING_IGNORED` and `ignoredArgs` (`markets-tool-sell-spot.ts:132-144`); the engine quote comes from `counterpartySalePriceCents` (`:151-155`, `src/farmbench/engine/market-system.ts:890-904`).
- `applyHaulWorkOrder` increments `state.elevator.tickets` (`src/farmbench/engine/crop-haul.ts:102-104`), making the `ELEVATOR_QUEUE` notice reachable (`market-system.ts:400-415`).
- `buildObservation` (`src/farmbench/engine/observe.ts:1179-1249`) has no enforcement/delivery field; `get_market_standing` (`src/farmbench/tools/registry/market-channels.ts:222-242`) reads the separate standing store. [[lat.md/tool-catalog#Observation and memory]]
- `docs/reference/scripted-year-baseline.json` records seed 1–3 profitCents −470,673 / +883,993 / +1,511,275 with no delivery-enforcement scenario; `README.md:3` and [[lat.md/validity-evidence#Baselines]] quote different figures. [[lat.md/validity#Publication gates]]
- Clock and invariant scaffolding are intact (1,460 ticks; [[lat.md/simulation#Phase clock]]).
