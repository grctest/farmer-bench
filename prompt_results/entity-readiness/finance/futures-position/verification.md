# Verification

Date: 2026-12-29. Entity: `futures position` (Futures, cash-settled
marked-to-market position with margin). Prompt:
`prompts/plan-prompt/finance-05-futures-position.md`.

## What was checked

1. Read every non-test Markdown file directly under `lat.md/` (excluding
   `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and
   `CHANGELOG.md`. Treated `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`
   and `lat.md/tools.md` as the current implementation map. Did not read
   `plans/` or `deferred/` for status.
2. Recorded the persona configuration: seed `3`, `standard` ruleset, canonical
   `standard` opening (`buildOpeningState`), horizon 365 days / 1,460 ticks.
3. Re-derived the instrument from current source:
   `TOOL_REGISTRY` → `providerVisibleTools` / `exportToolSchemas` →
   `availableToolsForState` / `isToolAvailableInPhase` →
   `validateToolArgs` / `normalizeToolArgKeys` → `invokeToolCore` →
   handler → engine mutation → Night caller → observation → scoring →
   invariants.
4. Traced all six futures tools and every settlement/write path:
   `buy_futures`, `close_position`, `roll_futures`, `deposit_futures_margin`,
   `get_futures_positions`, `get_futures_curve`.
5. Traced the engine authorities:
   `futuresQuoteCents`, `futuresMarkPriceCents`, `futuresSettlementEntries`,
   `futuresMaintenanceFloorCents`, `depositFuturesMargin`,
   `enforceFuturesMaintenance`, `markFuturesToMarket`, `settleExpiredFutures`,
   `nextFuturesPositionId`, `openPositionMarkToMarketCents`,
   `futuresMarginAssetCents`, `nightlyPositionMarks`.
6. Checked cross-instrument symbols named by the prompt:
   `lienSaleGuard`, `COVENANT_CHECK_DAY`, `COVENANT_THRESHOLDS`,
   `createInsurancePolicy`, `indemnityCents`, `optionPremiumCentsPerUnit`,
   `shouldExerciseOption`, `settleOptionPosition`, `createNegotiationSession`,
   `COUNTERPARTY`, `reputationPriceMultiplier`,
   `reputationTermsMultiplier`, `reputationServiceFeeMultiplier`,
   `recordDefaultReputation`, `runTick`, `postLedgerEntry`, `computeNav`,
   `assertStateInvariants`.
7. Checked result-code registration for every literal returned on the futures
   path against `src/farmbench/tools/tool-codes.ts`.

## Evidence classes

| Class | Use in this pass |
|---|---|
| `source-verified` | All current-state claims in all stage documents and findings |
| `committed-artifact` | Dated 2026-12 probe outputs under `prompt_results/agent-sales-readiness-v2/...`; cited only as historical context and as a hint for defects, never as proof of current runtime behavior |
| `runtime-probed` | None — no dispatcher probe was executed |
| `historical` | Prior audit IDs FUT-01/FUT-02/FUT-03 and earlier probe outputs |

## What was not run

- No `bun test`, no full check chain, no build, no typecheck.
- No live model provider.
- No fixed-seed public-dispatcher probe (this audit was not given explicit
  operator authorization for one).
- No source, test, catalog, configuration or `lat.md/` file was modified.

## Source anchors re-verified (present and live)

- `src/farmbench/engine/markets.ts`: `FUTURES_INITIAL_MARGIN_RATE`,
  `FUTURES_MAINTENANCE_MARGIN_RATE`, `FUTURES_CARRY_BPS_PER_DAY`,
  `FUTURES_CONVERGENCE_DAYS`, `_MAINTENANCE_MARGIN_RATE`,
  `_CARRY_BPS_PER_DAY`, `_CONVERGENCE_DAYS`, `EXCHANGE_FEE_BPS`,
  `exchangeFeeCents`, `postExchangeFee`, `futuresQuoteCents`,
  `futuresMarkPriceCents`, `ForwardMarketingContract`, `FuturesPosition`.
- `src/farmbench/engine/market-system.ts`: `futuresSettlementEntries`,
  `futuresMaintenanceFloorCents`, `FUTURES_MARGIN_CURE_DAYS`,
  `FUTURES_MARGIN_ENABLING_TOOL`, `depositFuturesMargin`,
  `enforceFuturesMaintenance`, `markFuturesToMarket`, `settleExpiredFutures`,
  `nextFuturesPositionId`, `futuresMarginAssetCents`,
  `openPositionMarkToMarketCents`, `nightlyPositionMarks`, `createMarketSystem`.
- `src/farmbench/tools/registry/markets.ts`: `buy_futures`, `close_position`,
  `deposit_futures_margin`.
- `src/farmbench/tools/registry/quotes.ts`: `get_futures_curve`,
  `get_futures_positions`.
- `src/farmbench/tools/registry/advanced-systems.ts`: `roll_futures`.
- `src/farmbench/engine/reputation.ts`: `COUNTERPARTY`,
  `reputationPriceMultiplier`, `reputationTermsMultiplier`,
  `reputationServiceFeeMultiplier`, `recordDefaultReputation`,
  `getReputationScore`.
- `src/farmbench/engine/tick.ts`: `runTick`, `CANONICAL_SYSTEM_ORDER`.
- `src/farmbench/engine/ledger.ts`: `postLedgerEntry`, `assertLedgerBalanced`.
- `src/farmbench/engine/scoring.ts`: `computeNav`, `forcedLiquidationBreakdown`.
- `src/farmbench/engine/state/invariants.ts`: `assertStateInvariants`,
  `assertFuturesPositions`.
- `src/farmbench/engine/lender.ts`: `lienSaleGuard`,
  `lienSaleStatusForLot`, `COVENANT_CHECK_DAY`, `COVENANT_THRESHOLDS`,
  `covenantInputsFromState`, `checkLenderCovenants`.
- `src/farmbench/engine/insurance-engine.ts`: `createInsurancePolicy`,
  `indemnityCents`.
- `src/farmbench/engine/options.ts`: `optionPremiumCentsPerUnit`,
  `shouldExerciseOption`, `settleOptionPosition`.
- `src/farmbench/engine/negotiation.ts`: `createNegotiationSession`.
- `src/farmbench/engine/observe-views.ts` / `observe-views-slices.ts` /
  `observe-alerts.ts` / `observe.ts`: `buildSalesObservationSlices`,
  `boundSalesSlices`, `SALES_SLICE_PRUNE_ORDER`, `SALES_SLICE_FLOOR`,
  `namedDeadlines`, `buildObservation`.

## Result-code audit detail

| Futures path | Literal | Registered? |
|---|---|---|
| `buy_futures` | `OK`, `INVALID_HEDGE`, `NON_BUSHEL_LOT`, `INSUFFICIENT_FUNDS`, `VALIDATION_ERROR` | yes |
| `close_position` | `OK`, `UNKNOWN_POSITION` | yes |
| `roll_futures` | `OK`, `UNKNOWN_POSITION`, `VALIDATION_ERROR`, `INSUFFICIENT_FUNDS` | yes |
| `deposit_futures_margin` | `OK`, `UNKNOWN_POSITION` | yes |
| `deposit_futures_margin` | `INVALID_DEPOSIT` | **no** (FUT-04) |
| `get_futures_curve` | `OK`, `VALIDATION_ERROR`, `NON_BUSHEL_LOT` | yes |
| `get_futures_positions` | `OK` | yes |

## Verdict derivation

- **Technical support → Partially functional.** The core instrument loop exists
  and its settlement math is balanced, but the margin-call cure path can
  produce a harness fault (FUT-04), a recovered position keeps a stale deadline
  (FUT-06), the default observation can hide a call (FUT-08), and the curve
  read rejects the handler's natural arguments (FUT-05). These are
  source-verified defects, not runtime-probed failures.
- **Economic result → not established.** No fixed-seed 365-day dispatcher run
  was performed. The instrument is a hedge (zero-sum price exposure plus 1 bp
  per side, 0.6 bp/day carry and margin opportunity cost), so a generic
  reference profit cannot establish entity profitability. The committed 2026-12
  seed-1 probe is historical and is not treated as current evidence.
- **Runtime status → not re-probed.** All behavioral claims are source-derived;
  no claim of runtime success is made.

## Limitations

- A source-only audit can establish a defect or an impossibility, but cannot
  prove a dispatcher path succeeds end to end. Any check that depends on seed
  draws, wall-clock provider behavior or exact market paths remains unverified.
- The `get_futures_curve` schema finding (FUT-05) is derived from the schema
  construction rules in `registry.ts` plus the recorded key table; it was not
  re-confirmed with a live Ajv validation call.
- The historical probe directory was read for context only. Its outputs are
  dated and may not reflect the current tree.

## Implementation verification (2027-01-02)

Commands run from `/workspace/farmer-bench` (narrow, targeted only):

| Command | Result |
|---|---|
| `bun test tests/unit/entity-readiness/futures-position-readiness.test.ts` | 14 pass, 0 fail (34 expect calls) |
| `bun test tests/unit/engine/sales-readiness-futures-margin.test.ts` | 9 pass, 0 fail (26 expect calls) |
| `bun test tests/unit/engine/enh-futures-mark.test.ts tests/unit/engine/enh-futures-fees.test.ts tests/unit/engine/enh-futures-curve.test.ts tests/unit/engine/enh-futures-roll.test.ts` | 10 pass, 0 fail (607 expect calls) |
| `bun test tests/unit/engine/p0-observation-exposure.test.ts tests/unit/engine/futures-position-ids.test.ts tests/unit/final-finance-math-standing.test.ts` | 27 pass, 0 fail (100 expect calls) |
| `bunx biome check --write tests/unit/entity-readiness/futures-position-readiness.test.ts` | fixed 1 file |
| `bunx biome check <touched src files>` | no errors (pre-existing shadow warnings only) |
| `bun test tests/unit/tools/result-code-inventory.test.ts` | 1 pass, 1 fail — pre-existing: 33 unregistered literals from unrelated domains (`AUCTION_SOLD`, `SHEAR_DUE`, …); `INVALID_DEPOSIT` is registered and absent from the missing list |

Schema probe: `exportToolSchemas()` for `get_futures_curve` now advertises
`crop`, `crop_id`, `days`, and `deliveryDays` (array of integers 1..365), and
`buy_futures` no longer advertises an unhandled `priceCentsPerBu` (it echoes
declared price args via `ignoredArgs`).

Not run (environment/compute limits): full test suite, whole-repo typecheck,
build, 365/730-day seed sweeps, golden/reference regeneration.
