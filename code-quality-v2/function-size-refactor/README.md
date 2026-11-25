# Function-size refactor — analysis-only audit (v2)

Read-only audit of `code-quality-prompts/06-function-size-refactor.md` against the **current** source tree. No source, test, config, `lat.md/`, plan, deferred, generated, README, or cache file was changed. Every "fix" in these pages is a **text-only proposal** for a later, separately authorized implementation pass. No live model provider was invoked; all reproduction is fixed-seed / provider-free.

## Index

1. [step-1-identify-oversized-functions.md](step-1-identify-oversized-functions.md) — authoritative gate semantics, measured offenders, headroom, and drift since the prior audit.
2. [step-2-map-responsibilities.md](step-2-map-responsibilities.md) — phase maps (validation / computation / mutation / reporting), pure vs stateful.
3. [step-3-extract-helpers.md](step-3-extract-helpers.md) — exact proposed helper contracts, call sites, and before/after shapes.
4. [step-4-preserve-order-and-draws.md](step-4-preserve-order-and-draws.md) — RNG draw addresses, canonical serialization order, Night/subsystem order, dispatcher guard order.
5. [step-5-cover-the-helpers.md](step-5-cover-the-helpers.md) — unit-test and `// @lat:` backlink plan.
6. [step-6-validation.md](step-6-validation.md) — commands attempted, **actual captured output**, and blockers. See also [validation-evidence.md](validation-evidence.md).
7. [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings with exact file/symbol-level fixes; in-scope findings separated from out-of-scope blockers.

## Headline result

The canonical gate `bun run function-size` **could not complete in this environment** (repeated `EIO` reading `typescript.js` and `src/**` directories). An AST-equivalent scanner using the gate's exact rule (per-file retry) measured **595 files / 9,515 functions / 0 functions over 800 lines / 11 functions at ≥700**. The largest is **791 lines — 9 lines of headroom** from the blocking `check` gate (`MAX_FUNCTION_LINES = 800`, empty exception maps).

No extraction from the prior audit was implemented: all 19 proposed helper names have **zero occurrences** in `src/`. Several functions *grew* since the prior report (`invokeToolCore` +78, `sellLivestockProduct` +21, `createPlantingWorkOrder` +20, `buildObservation` +34), and two newly large functions surfaced (`runScriptedFarmYears` 773, `runProviderDay` 660). The bees system contains **three** RNG draws inside one 781-line closure; the prior audit accounted for only the livestock draw.

## Environment notes

- `bun` is available at `./node_modules/.bin/bun` → `node_modules/bun/bin/bun.exe` (Bun 1.3.14, matches `package.json` pin). Absolute path was used for retries.
- The filesystem intermittently returns `EIO` on random file/directory reads; most reads succeed on retry. `/tmp` is a full 200 MB tmpfs shared with other work, so temp artifacts were kept minimal.
- `lat` CLI is not on `PATH`; the `lat_check` tool reports only `Check failed`. `git` refuses the repo with `dubious ownership`. Neither was reconfigured.
