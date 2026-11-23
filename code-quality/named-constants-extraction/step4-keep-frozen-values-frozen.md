# Step 4 — Keep frozen values frozen

Step 4 of the extraction loop: preserve exact values for hash order, system
order, phase windows, and catalog anchors; do not round or "improve" them.
Extraction changes *how a value is referenced*, never *what the value is*.

## Frozen value families in this codebase

| Family | Owner / source | Exact value(s) | Guardrail |
|---|---|---|---|
| Crop-year horizon | `core/calendar.ts:4` `DAYS_PER_CROP_YEAR` | 365 days | F-01 extraction references it; never round or change |
| Ticks per year | `core/calendar.ts:8` `TICKS_PER_CROP_YEAR` | 1460 ticks | F-02; alias `GRID_TICKS_PER_YEAR`, do not recompute differently |
| Phases per day | `core/calendar.ts:6` `PHASES_PER_DAY` | 4 | F-02; `engine/clock.ts` phase list owns the four phases |
| Phase windows / budgets | `engine/clock.ts:20-49` `PHASE_WINDOWS` | start/end hours 6/12/17/21, maxRounds 5/4/4/0 | frozen per `lat.md/simulation#Phase clock`; no extraction |
| Canonical system order | `engine/tick.ts:18-35` `CANONICAL_SYSTEM_ORDER` | 16 named slots in order | hash/comparability order; reordering needs golden review |
| Night finance order | `engine/finance-system.ts:75` `createFinanceSystem` | subsystem invocation order | "order is ledger-posting order and therefore hash order" (`:6-8`) |
| RNG domain separation | `core/rng.ts:7` `RNG_STREAMS` | 79 stream names, exact strings | changing a name perturbs draws / replays |
| Protocol / tool codes | `core/errors.ts:14` `ERROR_CODES`, `tools/tool-codes.ts:23` `CANONICAL_TOOL_ERROR_CODES` | exact string sets | stable wire contracts; do not re-inline or rename |
| Astronomy / physical | `core/calendar.ts:23,126,127` tilt 23.44, latitude 42°, equinox offset 81; `engine/weather.ts:289,291` solar mean / cloud 0.86 | exact decimals | F-06: name in place, keep digits |
| Catalog anchors / provenance | `catalog/data/**` JSON, 72 files with `provenance`; `catalog/provisional.ts#PROVISIONAL_REGISTER` | estimate/low values as shipped | never promote to calibrated truth; keep provenance block |

## What "frozen" means for the proposed fixes

1. `DAYS_PER_CROP_YEAR`, `TICKS_PER_CROP_YEAR`, `PHASE_WINDOWS`,
   `CANONICAL_SYSTEM_ORDER`, `RNG_STREAMS`, `ERROR_CODES`, and
   `CANONICAL_TOOL_ERROR_CODES` are already named and documented. The only
   permitted change is that *call sites* reference the owner (F-01, F-02);
   the owner definitions themselves are untouched.
2. The astronomy digits `23.44`, `81`, `42`, `8`, `12`, `0.86`, `10_000`
   are named in place (F-06) with the same precision. No rounding to "nice"
   numbers (e.g. 23.5 or 80) is allowed.
3. The provisional apiary/credit thresholds (F-04, F-05, F-07) are **not**
   frozen-calibrated; they must be labelled provisional in their comments,
   and their numeric values must still remain unchanged in this extraction.
4. No catalog JSON is edited. Catalog `estimate`/`low` values stay behind
   their loaders and retain their provenance blocks; the extraction never
   turns a catalog number into a code constant presented as authoritative.
   [[lat.md/catalog-domains#Catalog domains#Registers and realism data]]
5. Architecture boundaries: engine ↔ tools ↔ runner imports are not crossed
   by a new constant. Calendar/tick constants are exported from `core/`, a
   leaf module, so importing them anywhere does not create a cycle; confirm
   with `bun run cycles`.

## Evidence the frozen values are load-bearing

- `lat.md/design-decisions#Design decisions#Hash order` states "Anything that
  can reach a hash has a fixed, explicit order", citing
  `finance-system.ts#createFinanceSystem` and `canonical.ts#compareCodeUnits`.
- `lat.md/design-decisions#Design decisions#Comparability contracts` cites
  `tick.ts#CANONICAL_SYSTEM_ORDER` and `assertSameSystemSet` as the contract
  whose drift fails loudly.
- `lat.md/core-primitives#Calendar` names the 365-day / 1460-tick horizon and
  the unit conversions that must keep exact values.
- `lat.md/validity-evidence#Baselines` and `scripts/check-reference-year.ts`
  pin the current reference result; `bun run reference:check` passes in this
  baseline (see `step6-validation.md`).

Any implementation of the proposals must produce identical type-check and
reference-year output; a changed output would prove a value was altered and
the change must be reverted.
