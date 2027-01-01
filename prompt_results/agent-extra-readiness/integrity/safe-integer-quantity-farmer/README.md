# Prompt: The safe-integer quantity farmer

Audit of FarmBench under the lens "every inventory quantity and money field stays a non-negative safe integer", re-derived from current source and fixed-seed (`--seed 1`) runtime probes on 2026-12-29.

## Updated verdict (2026-12-31)

**Compliant — every inventory quantity and money field is a non-negative safe integer, enforced at the hub and rounded at the writers.**

- The invariant hub no longer exempts mass/volume units: `assertNonNegative` routes every inventory lot quantity through `assertSafeInteger`, so fractional `kg`, `lb`, `cwt`, `short_ton`, `tonne`, `L` and any other unit fail at the phase boundary (regression test `safe-integer-quantity.test.ts`).
- Fertiliser application rounds the reserved and applied quantity (`Math.round(rate * acres)`), post-harvest grading rounds `kgToLotUnit` to whole units and clamps the pass to capacity, and the residual-capacity zero-cost posting is fixed.
- `assertNonNegativeInteger` is now called at the inventory settlement, fertiliser consumption, sale and post-harvest write boundaries; the hub calls `assertSafeInteger` directly.
- `fertilise_field` accepts `rateLbPerAcre`; `get_observation` `storageCondition.lots` exposes `quantity`, `unit` and `valueCents`.
- Money already passed; no money invariant was weakened. Remaining report items are documented as verified or blocked in [findings-and-fixes.md](findings-and-fixes.md) (Implementation status).

## Original audit verdict (2026-12-29)

**Partially compliant — money stays safe-integer; inventory quantities do not.**

- Money: `postLedgerEntry` / `validatePostingEntries` reject fractional, negative and unsafe amounts, and `assertStateInvariants` rejects fractional/unsafe/negative money. Live `sell_spot` settles clean (probe P4b, P6).
- Quantities: the invariant hub explicitly exempts mass and volume units, and live tools store fractional quantities (`lb` after fertilise, `cwt` after post-harvest grading). The published `assertNonNegativeInteger` guard has only one live caller; `assertStateInvariants` never calls `assertSafeInteger` (probes P3, P6, P8b).
- Net: the documented "every physical quantity passes `assertNonNegativeInteger`" contract is not enforced. ~half the lens passes; the quantity half fails.

## Evidence summary

| Check | Result | Evidence |
|---|---|---|
| `get_inventory` exposes quantity + unit | pass | P1 |
| Converters round before storage | fail — raw floats returned, stored in post-harvest | P2, P8b |
| Per-acre application rates round to integer | fail — `rate * acres` consumed unrounded | P3 |
| Money postings safe integers | pass | P4, P4b |
| `assertSafeInteger` live before every write | fail — absent from invariant hub | P5 + static |
| `assertStateInvariants` checks all quantity + money fields | partial — rejects `bu`/`lot`/negative/unsafe, exempts `kg`/`lb`/`cwt`/`short_ton`/`tonne`/`L` | P6 |
| Long-season accumulation (2-day fixed-seed walk) | pass for clean operations — no fractional money/quantity produced | P7 |
| 365-day fixed-seed year | committed seed-1 artifact completes; 0 harvested lots; no safe-int evidence recorded | baseline JSON |

## Post-implementation evidence (2026-12-31)

| Check | Result | Evidence |
|---|---|---|
| Hub rejects fractional mass/volume lot quantities | pass | `tests/unit/engine/safe-integer-quantity.test.ts` |
| Per-acre rate rounds to integer | pass | fertilise probe: 12.345 lb/ac × 40 ac → 4506 lb remainder |
| Post-harvest stores whole cwt and clamps capacity | pass | post-harvest probe: raw 824 cwt / graded 169 cwt; second pass `CAPACITY_EXCEEDED` |
| Residual capacity never posts zero-cost ledger entry | pass | `postharvest.ts` epsilon clamp + zero-cost skip |
| `rateLbPerAcre` alias accepted | pass | fertilise probe `QUEUED` |
| Observation exposes lot quantity/unit/value | pass | `storageCondition.lots` in `buildObservation` |
| `assertSafeInteger` is the hub guard | pass | `assertNonNegative` calls it directly |
| 2-day fixed-seed walk clean | pass | 8 ticks, 0 fractional lots |

## Report contents

- [verification.md](verification.md) — evidence classes, probe log, source anchors, doc anchors, limitations
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings with symbol-level fixes
- [01-orientation.md](01-orientation.md) — observation tools and units
- [02-unit-conversion.md](02-unit-conversion.md) — t/cwt and kilogram conversion rounding
- [03-rate-application.md](03-rate-application.md) — per-acre rate application
- [04-money-postings.md](04-money-postings.md) — cash and price fields
- [05-guard-invocation.md](05-guard-invocation.md) — `assertSafeInteger` live callers
- [06-hub-assertion.md](06-hub-assertion.md) — `assertStateInvariants` coverage
- [07-long-season-accumulation.md](07-long-season-accumulation.md) — accumulated conversions over time
- [08-evidence-settlement.md](08-evidence-settlement.md) — seed-1 evidence and settlement

## Evidence classes used

- `lat.md` — design-document claim (cited section).
- `source-verified` — traced in current `src/` including live-caller chain.
- `runtime-probed` — executed under Bun 1.5.0 with seed `1` against the public dispatcher.
- `committed-reference` — checked the committed seed-1 year artifacts.

## Method

All probes were run with seed `1` via the public dispatcher (`createRun({ seed: '1' })` → `createSession` → `invokeTool`), scripted under `/tmp/safeint-probes/`. No live model provider was called. A full 365-day dispatcher walk was not run (≈10 s+ per simulated day in this environment); year-scale evidence uses the committed seed-1 reference artifacts (see [verification.md](verification.md#limitations)).

