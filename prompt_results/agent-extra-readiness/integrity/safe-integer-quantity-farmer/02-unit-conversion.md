# Stage 2 — Unit conversion

## Question

Do t/cwt and kilogram conversions produce whole units before storage, and are the documented helpers live?

## Intended contract (docs)

`lat.md/core-primitives.md#Units` (line 23) names `[[src/farmbench/core/units.ts#hundredweightsToKilograms]]`, `#shortTonsToKilograms`, `#bushelsToKilograms`, `#toScaledInteger`, and `#fromScaledInteger` as the canonical mass/scaled-integer converters. `lat.md/core-primitives.md#Money and rounding` (line 17) pairs them with `assertSafeInteger`. The audit prompt (§3.2) expects "results are rounded to whole units before storage".

## What works

- `toScaledInteger` itself is correct: seed-1 probe `toScaledInteger(2.3, 1) = 2`, `toScaledInteger(2.3, 100) = 230`, `fromScaledInteger(230, 100) = 2.3`, all via `assertSafeInteger(roundHalfEven(...))` (`src/farmbench/core/units.ts#toScaledInteger:180-191`).
- `core/money.ts#roundHalfEvenRatio:33` and `#applyRatioHalfEven:58` provide exact bigint-ratio half-even rounding when called.
- `harvestToInventory` quantizes harvested lots with `Math.round(input.harvestedQuantity)` and `Number.isSafeInteger(quantity)` (`src/farmbench/engine/harvest.ts#harvestToInventory:333-348`), so crop harvest lots are stored as whole units.

## What is broken or missing for an AI agent

- **Every documented converter returns a raw float, not a rounded whole unit.** Seed-1 probe: `tonnesToKilograms(1.2345)=1234.5`, `hundredweightsToKilograms(2.3)=104.3262451`, `shortTonsToKilograms(1.1)=997.9032140000002`, `bushelsToKilograms('corn', 1.5)=38.10175908`, `kilogramsToBushels('corn', 100)=3.936826110444242`. `convertByFactor` (`units.ts:208-213`) only calls `assertFiniteNumber`, never `toScaledInteger`/`assertSafeInteger`.
- **The one rounding helper has no caller.** A whole-tree caller scan found `toScaledInteger` and `fromScaledInteger` referenced **only in `units.ts` (definition), `public/core.ts` (re-export), and `tests/unit/core/units.test.ts`**. Same for `tonnesToKilograms`, `hundredweightsToKilograms`, `shortTonsToKilograms`, `bushelsToKilograms`, `kilogramsToBushels`: no `src/` production caller. A published helper with no live caller is a defect per prompt §4.
- **Production conversions use unrelated inline constants.** `src/farmbench/tools/registry/storage.ts#rootQuantityCwt:105-117` uses `CWT_PER_TONNE = 22.046226` and `CWT_PER_SHORT_TON = 20` (lines 45–47) — raw multiplication/division for capacity checks. `src/farmbench/engine/crop-completion.ts#residueKgHaForHarvest:323-342` uses `2.20462`/`907.18474`/`2.47105` literals instead of the canonical table. There is no conversion tool among 408 registered tools.
- **The "rounded before storage" guarantee is therefore not implemented by the named helper.** The only quantization observed on a stored quantity is the unrelated `Math.round` in `harvestToInventory`; conversion inputs from t/cwt never pass through a rounding choke point.

## Fix

1. Route every mass/quantity conversion that can reach inventory storage through `toScaledInteger(value, 1)` (whole units) or a new `convertMassToWholeUnits(from, to, value)` that wraps it; replace the inline constants in `storage.ts#rootQuantityCwt` and `crop-completion.ts#residueKgHaForHarvest` with the canonical `core/units.ts` converters.
2. Add a read-only `convert_units` tool to `src/farmbench/tools/registry/observability.ts#observabilityToolEntries` that returns `fromUnit`, `toUnit`, `value`, and a safe-integer `roundedValue` via `toScaledInteger`, so the agent's conversion actions are observable through the dispatcher.
3. Either wire the helpers into production or mark them advisory in `lat.md/core-primitives.md#Units`; add a caller-existence regression using `scripts/check-unused-exports.ts` for the conversion family.

## Evidence citations

`src/farmbench/core/units.ts#convertByFactor:208-213`, `#toScaledInteger:180-191`, `#hundredweightsToKilograms:102-104`, `#shortTonsToKilograms:112-114`, `#tonnesToKilograms:122-124`, `#bushelsToKilograms:132-137`; `src/farmbench/tools/registry/storage.ts:45-47,105-117`; `src/farmbench/engine/crop-completion.ts:323-342`; `src/farmbench/engine/harvest.ts#harvestToInventory:333-348`; probe `main.ts` (`helperSemantics`, `toolSurface.convertTools`).
