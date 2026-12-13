# Verification

## Evidence setup

- Seed: 1. Ruleset: `realism_v1`. Opening: canonical standard. Horizon: 365 days.
- Runtime: **not re-probed**. No `bun test`, no check chain, no model provider.
  Evidence class: `source-verified` only.
- No file outside this target folder was modified.

## What was verified (source)

- Non-finite numbers refused before hashing:
  `core/canonical.ts#encode:98-108`, `canonicalHash:56-64`.
- Money and quantity guards: `core/money.ts:24-50`,
  `roundHalfEvenRatio:54-82` (zero denominator), `allocateMoney:84-143`
  (zero total weight).
- Finite-number helpers: `core/numerics.ts:3-8`, `roundHalfEven:11-28`,
  `compensatedSum:31-52`.
- Schema boundary: `tools/registry.ts:784-853` (every tool gets a schema),
  `runner/tool-validation.ts#validateToolArgs:286-357`, Ajv
  `strictNumbers` default in `catalog/validate.ts:18`.
- Invariant guard after handlers: `runner/dispatcher.ts:1540-1556`.
- State invariants: `engine/state/invariants.ts:215-246` (clock/cash counters),
  `1236-1255` (clock consistency), `852-853` (positive work-order acres),
  `1453-1456` / `1515-1545` (integer quantities, fractional acres exception).
- Harvest path: `crop-completion-harvest.ts:178-192`, `370-376`,
  `1309-1318`, `1520-1531`; `harvest.ts#harvestToInventory:811-852`,
  `908-914`; `storage-logistics.ts#consumeInventoryQuantity:885-926`.
- Livestock per-head guards: `livestock-cohorts.ts:481-517`, `623-659`;
  `livestock-tick.ts:842-845`; `livestock-welfare.ts:130-134`, `246-273`;
  `livestock-nutrition.ts:565-576`, `781-790`; `livestock-reserves.ts:600-602`;
  `livestock-disease.ts:330`, `347`; `livestock-breeding.ts:148-167`;
  `livestock-value.ts:142-235`.
- NAV and score: `engine/scoring.ts#assembleNav:918-1046`,
  `scoreFarmRun:1320-1389`; `persistence/persisted-json.ts#parsePersistedScore:200-235`,
  `#parsePersistedOutcome:252-266`.

## What was not verified

- No degenerate state or argument was fed to the engine at runtime; all
  outcomes are derived from guards and invariant order.
- The fractional-sale rejection is inferred from the invariant list and the
  post-handler guard, not observed.
- No fuzzing was run.

## Search queries used

- `rg -n "Number\\.isFinite|Number\\.isSafeInteger|NaN|Infinity" src/farmbench/engine src/farmbench/core src/farmbench/tools`
- `rg -nE "/[^/=]*\\b(head|count|total|length)\\b" src/farmbench/engine`
- `rg -n "assertNonNegativeInteger|assertSafeInteger|assertFiniteNumber" src/farmbench`
- `rg -n "quantityKg|quantity_kg|NUMERIC_KEY_SUFFIX|TYPED_TOOL_ARGS" src/farmbench/tools`
- `rg -n "assertStateInvariants\\(nextState\\)|INVARIANT_VIOLATION" src/farmbench/runner`
- `rg -n "harvestedQuantity|valueCents|consumeInventoryQuantity" src/farmbench/engine`

## Evidence summary

Non-finite and unsafe numbers are refused at hashing, at the schema boundary,
in money helpers, and by the post-handler invariant guard. Three low-severity
hardening gaps were found (fractional quantity typing, one unguarded division,
one degenerate value-removal branch). Verdict: **Functional with low-severity
boundary gaps** - Low 3.
