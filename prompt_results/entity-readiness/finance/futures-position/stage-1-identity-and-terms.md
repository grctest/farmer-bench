# Stage 1 — Identity and terms

**Stage verdict: Partially functional.** Terms are catalog-/state-derived and exposed by the readout with state-derived values, but the opening tool's crop-id spelling is dead (FUT-05) and the legacy convergence constant is published-only by design.

Persona: seed `1`, standard ruleset/scenario, 365-day horizon. All claims **source-verified**; runtime not re-probed.

## Evidence matrix

| Gate | Status | Evidence class |
|---|---|---|
| Exposed — exactly one registry entry, correct domain/phase, provider-visible | Pass | source-verified |
| Exposed — schema admits every handler argument and alias | **Fail (FUT-05; FUT-08)** | source-verified |
| Reachable — read tools available in all phases with no hidden prerequisites | Pass | source-verified |
| Executed — handler derives values from persisted state | Pass | source-verified |
| Effective — constants single-sourced, no caller-supplied rate/price/premium/deadline | Pass | source-verified |
| Observable — readout publishes terms, marks and enabling tool | Pass | source-verified |
| Settled/durable — terms survive tick/year via persisted market state | Pass | source-verified |
| Repeatable — no term drift across cycles | Pass | source-verified |

## Complete trace

| Element | Current source reality |
|---|---|
| Public tool / action / exact schema | `get_futures_positions` (`markets`, `*`, `readOnly: true`, no hand-written schema → generated closed read schema); `get_futures_curve` (`markets`, `*`, `readOnly: true`, handler keys `cropId`/`crop`/`deliveryDays` — the last is omitted from the closed schema, FUT-08). |
| Registration / availability | Single entries `src/farmbench/tools/registry/quotes.ts#getFuturesPositions` (order 75) and `#getFuturesCurve` (order 74.3); `TOOL_BY_NAME` throws on duplicate names (`registry.ts`, lines 908–917); no `placeholder`/`agentSafe:false` on either; `availableToolsForState` admits them in every phase (phase `*`, `isAgentAdmitted`). |
| Handler | `getFuturesPositions.invoke` maps `state.market.positions` to rows with `...position`, `markCents` from `futuresMarkPriceCents`, `unrealizedPnlCents` (signed by `side`), `initialMarginAtMarkCents = round(notional × 0.08)`, `marginBasis: 'mark'`, `maintenanceFloorCents` from `futuresMaintenanceFloorCents` when a market exists (else `notional × 0.06`), `enablingTool: 'close_position'` (`quotes.ts`, lines 681–718). |
| Engine mutation | None — both tools are read-only projections. |
| Scheduler / Night caller | Not applicable to reads; the same quote authority is consumed Nightly by `markFuturesToMarket` and `settleExpiredFutures`. |
| Persisted state / invariants | Terms live on `state.market.positions` (`FuturesPosition`: `crop`, `side`, `quantityBu`, `entryPriceCents`, `expiryDay`, `expiryYearIndex`, `marginCents`, mark fields, margin-call fields). `assertStateInvariants` runs each tick (`tick.ts#runTick`, line 117) but does not check position-id uniqueness (FUT-04). |
| Observation / alert | Readout is the dedicated observation; `namedDeadlines` adds `futures:expiry` with `close_position`; `MARGIN_CALL` notice carries `deposit_futures_margin`. |
| Ledger / NAV | No posting from the readout; the margin bucket NAV reads `accountBalanceCents(ledger, 'margin')` through `scoring.ts#futuresMarginAssetCents`. |
| Exact symbols | `markets.ts#FUTURES_INITIAL_MARGIN_RATE:129`, `#FUTURES_MAINTENANCE_MARGIN_RATE:136`, `#FUTURES_CARRY_BPS_PER_DAY:139`, `#FUTURES_CONVERGENCE_DAYS:147`, aliases `:156–158`, `#futuresQuoteCents:725`, `#futuresMarkPriceCents:740`; `market-system.ts#futuresMaintenanceFloorCents:1231`; `quotes.ts#getFuturesCurve:146`, `#getFuturesPositions:671`. |

## Reality vs intent

- The prompt's four constants exist at the cited lines. `0.08` is the live opening margin (`markets.ts#buy_futures` usage, line 1205), `0.06` is the live maintenance base via alias (`market-system.ts`, line 1239), `0.6` bps/day is live in the deferred quote (`markets.ts`, line 725), and `120` is a published compatibility constant with **no** live math caller — `events-markets.md` line 23 explicitly says it "remains only as a published compatibility constant". This is the FUT-03 caveat, not a defect.
- No caller-supplied rate, price, premium or deadline reaches the instrument: `buy_futures` derives `entryPrice` from `futuresQuoteCents` and margin from `FUTURES_INITIAL_MARGIN_RATE`; `close_position` and all Night settlement paths derive the mark from `futuresMarkPriceCents`. Caller price aliases are denylisted by `markets.ts#IGNORED_SALE_PRICE_ARGS` (see `tools.md`, line 47).
- Resolved since prior audit: FUT-01 — the readout now calls `futuresMaintenanceFloorCents`, so the displayed floor includes the standing uplift (`quotes.ts`, line 706).
- Open: FUT-05 (opening tool ignores `crop_id`/`cropId` although its schema shows them) and FUT-08 (`deliveryDays` missing from the closed `get_futures_curve` schema). See [findings-and-fixes.md](findings-and-fixes.md).
