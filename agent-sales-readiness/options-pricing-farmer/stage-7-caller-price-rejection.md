# Stage 7 — Caller-price rejection

This stage passes. Both dispatcher routes derive their numbers from the engine, and the seed-1 probe confirms a caller-supplied mark is ignored even when set to 1e9. The premium cannot be caller-supplied at all; the strike is caller-chosen but bounds-validated by the catalog. Two smaller controls remain: the `exercise` boolean is caller-controlled, and a caller-supplied `positionId` can collide with an existing id.

## What works

- `settle_option` reads `callerMark = numberArg(input, 'underlyingPriceCents', NaN)` but settles with `marketPrice(market, position.underlyingCropId)` (`src/farmbench/tools/registry/advanced-systems.ts:748-752`), and reports the ignored argument in `ignoredArgs` (`:849-851`). The code comment explicitly documents the anti-mint rationale (`:743-747`). [[lat.md/validity#Exploits, metamorphic, and counterfactual]]
- **Probe-confirmed:** `settle_option({positionId:'OPT-0-1-1', underlyingPriceCents:1_000_000_000, exercise:true})` returned `reason:'exercised'`, `cashCents: 0`, `settlementCashDeltaCents: 0`, `ignoredArgs: ['underlyingPriceCents']` — the engine mark (460¢) was below the 500¢ strike, so no payout was minted.
- There is committed validity evidence for the same invariant: `engine_option_caller_mark` inside `collectEngineExploitEvidence` (`src/farmbench/validity/engine-exploits.ts:48,92-123`) opens a long, attempts a 1e9 mark with forced exercise, and fails closed if the cash delta exceeds the engine intrinsic; it is consumed by the exploit gate ([[lat.md/validity-evidence#Engine exploit evidence]], [[lat.md/validity#Exploits, metamorphic, and counterfactual]]).
- `open_option` has no premium or margin argument: `optionPremiumTotalCents` and `optionMarginCents` are derived from the catalog contract plus validated strike/quantity (`advanced-systems.ts:588-634`; `src/farmbench/engine/options.ts:40-64,343-364`). The `strikeCentsPerUnit` supplied by the caller must be a safe integer within the contract's min/max band.

## What is broken or missing for an AI agent

- **F-08 — `exercise` is a caller-controlled override.** `settle_option` uses `input['exercise']` verbatim when it is a boolean (`advanced-systems.ts:753-756`), bypassing `shouldExerciseOption` (`src/farmbench/engine/options.ts:196-204`). Forced exercise is not a price mint (settlement flow still uses the engine mark and signed intrinsic), but it lets an agent realize a losing short early or avoid a winning long's automatic exercise; unlike the mark, there is no `ignoredArgs` disclosure or advisory guard.
- **Caller-supplied `positionId` is unguarded.** `positionId = stringArg(input,'positionId') || generated` (`advanced-systems.ts:602-604`) and the new position is appended without checking for an existing id (`:710-714`). A duplicate id makes `settle_option`'s `.find()` (`:736-738`) ambiguous and can orphan the first position.
- **The strike is caller-chosen within a wide band.** For `opt-corn-call-dec`, strike 400–800¢ yields a premium from 16¢ to 32¢/unit at a flat 4%, so a 2× premium swing is achievable purely by picking a strike — legitimate but unledgered as a valuation decision, because it is not tied to the 460¢ underlying. [[lat.md/catalog-domains#Water, sensors, and contracts]]
- `optionPremiumCentsPerUnit` uses `Math.max(1, …)` (`options.ts:33-36`), so a zero or near-zero premium_pct contract would still charge 1¢/unit; harmless today but it means the engine quote is not strictly catalog-faithful.

## How to fix

- Derive `exercise` from `shouldExerciseOption` using the engine mark and reject/report an explicit `exercise` override unless a documented `force_close` intent exists; surface it in `ignoredArgs` like the mark when rejected.
- Reject a duplicate `positionId` in `open_option` with `VALIDATION_ERROR` before appending, and prefer an engine-generated id unless an idempotency key is needed.
- Add a regression probe that attempts both a caller mark and a caller premium (`premiumCentsPerUnit`/`priceCentsPerUnit`) and asserts both appear in `ignoredArgs` and never change cash.

## Evidence

Seed-1 probe: caller mark 1e9 fully ignored, `ignoredArgs:['underlyingPriceCents']`, engine mark 460, zero cash. Source-verified: `advanced-systems.ts:588-634,736-763,849-851`; `options.ts:40-64,196-204,343-364`; `engine-exploits.ts:92-123`; `input-schema-fallbacks.json#tools.open_option` / `#tools.settle_option` ([[lat.md/tool-domains#Schema fallbacks]]). Probe ran successfully (folder README, F-11).
