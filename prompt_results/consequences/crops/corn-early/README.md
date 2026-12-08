# Consequence audit — corn early hybrid (`corn_early`)

## Scope

Entity: early hybrid corn, catalog id `corn_early`. Audit of neglected, delayed, mistimed,
unharvested or mis-stored hybrid corn, and of whether the deliberate aliases to `corn` erase
identity or hide missing coverage. No source/test/catalog/`lat.md` file was modified; nothing ran.

## Run identity

- Seed `42` (shared brief). Prompt seed sweep: **not re-probed**.
- Ruleset `standard`, scenario "standard diversified farm", observability `full`, livestock `herd`,
  perturbation `baseline`, difficulty `standard`, stance `pragmatist`.
- Horizon 365 days; 730 for year-boundary claims. `realism_v1` for frost-pocket claims: not probed.
- Runtime: **not re-probed**. No tests, lint, typecheck, `lat check` or provider.

## Evidence classes

source-verified (default), committed-artifact (catalog magnitudes), historical (none available),
runtime-probed (none).

## Overall verdict

**Partially functional.**

### Technical support

The hybrid is a first-class catalog id with its own GDD target (1250), planting/ harvest windows,
yield ceiling (195), N reference (150) and calibrated planting window
(`timing-curves.ts:351-359`). Aliases at live call sites are intentional and mostly correct: grain
handling (`drying.ts:108-110`), water-stress Ky (`yield.ts:226`), flowering heat
(`crop-zones.ts:1478-1480`), seed bushel weight (`seed-populations.ts:89-98`) and RMA insurance
(`calibrated-finance.ts:148-160`). The gap is that hybrid-specific stress/replant coverage is
incomplete: there is no `REPLANT_TRIGGERS.corn_early` entry (`timing-curves.ts:522-580`).

### Economic result

The trade-off is partly real: the −4% seed premium is applied through
`varietySeedCostCentsPerAcre` (`catalog/varieties.ts:142-156`) from
`varieties.json` `corn_early_95rm.seed_cost_premium_pct = -4`, the 55% disease rating feeds pest
sensitivity (`crop-completion.ts:1061-1071`), and the 195 bu/ac ceiling is distinct. But the lower
ceiling's disease and frost-escape consequences share the full-season corn implementation, and thin
stands cannot trigger the hybrid's own replant advice.

### Enhancement pass

- Overall verdict: **Partially functional -> Partially functional** (unchanged).
- Finding counts: **4 confirmed / 1 corrected / 1 invalidated / 0 new** (see
  `findings-and-fixes.md#Enhancement pass summary`).
- Material deltas: E-06 is invalidated because the 0.96 APH haircut is documented intent
  (`calibrated-finance.ts:130-133`); E-05's pest-weight math is `1 − 0.3 × resistance` (0.835 at
  55%); E-03's window fix must be applied in the zoned booking path, which returns before the gate.
  No runtime probe was run.

## Files

`gate-01…gate-10`, `causal-chain-matrix.md`, `findings-and-fixes.md`, `verification.md`.

## Coverage caveats

- No runtime frost comparison between `corn` and `corn_early`; the −8-day escape is source-derived
  from the 1250 vs 1425 GDD target and the earlier calendar windows.
- The 55% figure is a variety trait, not a crop-catalog field; it reaches settlement only when that
  SKU is the purchased variety.
