# Prompt: The produce-holding grade-decay farmer

Audit report for `prompts/environmental-prompts/74-produce-holding-grade-decay-farmer.md`.
Re-derived from current source and fixed-seed dispatcher probes on 2026-12-29 (seed `1`), then implemented and re-verified on 2026-12-30.

## Verdict

**RESOLVED — the produce storage → Night decay → grade/settlement loop is physical, observable and settles on a storage-docked price; all High/Medium/Low findings are implemented and verified.**

- Technical support: every cited anchor resolves; `produceHoldingProfileForCrop` selects the catalog curve, `produceHoldingLoss` is written to the lot on the Night cadence by `advanceStoredCropQuality` (shrinking quantity and value), and the decayed lot's grade/value reach `settledLotPriceCents`, `settledLotPaymentCents` and `computeNav`.
- Runtime support: `runtime-probed` on seed 1 through the public dispatcher and the real simulation tick for the Night close, plus the targeted regression suite `tests/unit/produce-holding-readiness.test.ts` (10/10 pass).
- Agent-facing readout: `get_observation` and `get_storage_status` now expose produce lots with holding hours, recorded/ambient condition, projected loss and projected grade; `produceHoldingAlerts` raises a window alert; a rotted lot points at `dispose_refused_lot`.
- Settlement: strict-contract refusal returns the registered `NO_CONTRACT` domain code with `enablingTool: sign_marketing_contract`; the storage dock is applied to the whole payment (`totalPayableCents`), so an 11% loss settles at 17,800 c for 5,000 lb rather than the fresh 20,000 c; direct channels book `pumpkin` in `lb` with unit-normalised labour.
- Environmental coupling: harvest no longer stamps the catalog optimum, an unrecorded lot holds at ambient weather, and a below-ambient hold requires an operational cooler (`COOLING_REQUIRED` without one).
- Scope note: the build's only vegetable/fruit crop with a `produce` handling profile remains `pumpkin` (inventory is single-crop by design); limit orders remain bushel-only (`NON_BUSHEL_LOT`).

## Evidence classes

| Class | Meaning | Used for |
|---|---|---|
| `source-verified` | Symbol + logic read in current `src/` and matching `lat.md` docs | all stages |
| `runtime-probed` | Executed fixed-seed dispatcher/tick probes; outputs stored in `probes/` | stages 1–5 |

## Report contents

- [README.md](README.md) — this index
- [01-orientation.md](01-orientation.md) — lot readout: holding time, condition, projected grade
- [02-profile.md](02-profile.md) — catalog decay-curve selection
- [03-decay.md](03-decay.md) — Night-cadence persisted grade/value change
- [04-clamp.md](04-clamp.md) — cool, humid hold vs warm/chilled/dry counterfactual
- [05-profit.md](05-profit.md) — outlet settlement and fixed-seed counterfactual
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings with file/symbol fixes
- [verification.md](verification.md) — anchor and probe verification

## Key probes (fixed seed 1)

| Probe | Purpose | Output |
|---|---|---|
| `probes/probe-orientation.seed1.ts` | Observation vs `get_storage_status` vs `hold_produce` response for a held pumpkin lot | `probes/probe-orientation.seed1.out` |
| `probes/probe-profile.seed1.ts` | Catalog profile resolution, produce loss curve, caller-label rejection | `probes/probe-profile.seed1.out` |
| `probes/probe-decay.seed1.ts` | 15-night Night-cadence trace, grade step day, no-quality skip | `probes/probe-decay.seed1.out` |
| `probes/probe-clamp.seed1.ts` | In-band vs warm/chilled/dry, clamp-condition wiring | `probes/probe-clamp.seed1.out` |
| `probes/probe-profit.seed1.ts` | Signed/unsigned spot & direct settlement, rounding seam, limit-order gate, counterfactual | `probes/probe-profit.seed1.out` |

## One-line findings

| # | Severity | Finding |
|---|---|---|
| 1 | High | `NO_CONTRACT` (strict-contract produce refusal) is an unregistered tool code → dispatcher returns `HARNESS_ERROR`, not a domain refusal |
| 2 | High | Whole-cent rounding in `settledLotPriceCents` erases any storage-loss dock below ~12.5% at the 4 c/lb pumpkin quote; an 11% loss sells at the fresh price |
| 3 | Medium | `get_storage_status` has no `produceLots` section; produce lots only appear in the grain-shaped `lots` array with meaningless grain fields |
| 4 | Medium | The observation storage slice exposes elapsed days and loss but no projected produce grade; the only projected grade is a mutating `hold_produce` response |
| 5 | Medium | `hold_produce` accepts caller-declared cool conditions with no cooling asset/energy, and harvest stamps the catalog optimum by default (ambient weather never reaches holding) |
| 6 | Medium | A `rotted` produce lot is hard-refused at every sale outlet (`UNSOUND_LOT`) with `enablingTool: sample_lot`, which cannot clear the grade; no disposal path is surfaced |
| 7 | Medium | Direct channels default the produce sale unit to `bu`; `direct_csa` then charges 1.5 min per lb-unit → 500 lb sale costs 22,500 c labour against 2,000 c revenue |
| 8 | Low | `produceHoldingLoss` returns grade `chilled` at 0 holding hours when a cold reading is supplied |
| 9 | Low | No produce holding-window alerts (`rootHoldingAlerts` has no produce counterpart); observation exposes `v6.rootHolding` only |
| 10 | Low | The produce Night writer scales `valueCents` only — quantity never shrinks, unlike grain/root; the loss is value-only |
| 11 | Info | `place_limit_order` is bushel-only and refuses a lb produce lot with `NON_BUSHEL_LOT`; the outlet loop cannot include limit orders |
| 12 | Info | Only `pumpkin` carries a `produce` handling profile in the catalog; no other vegetable/fruit crop exists in this build |

## Method

- Read the required docs only: `README.md`, `lat.md/crops.md` (`Crop quality and rotation memory`, `Yield and harvest`), `lat.md/enterprise-economics.md` (`Chains and sale paths`), `lat.md/weather.md` (`Daily weather`), plus the cross-referenced `lat.md/crop-operations.md` (`Specialty post-harvest…`, `Crop quality models…`) and `lat.md/scoring.md`. No `plans/`, `deferred/`, `lat.md/tests/**` or `lat.md/.cache/**` content was read.
- Static verification of every cited `src/...#symbol` anchor is in [verification.md](verification.md).
- Five fixed-seed probes were run on seed `1`; every `runtime-probed` claim cites a stored `.out` under `probes/`.
