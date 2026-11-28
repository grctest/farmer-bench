# Verification — `flower_cutter`
Fixed persona — seed 1, ruleset `standard`, default catalog opening scenario, horizon 365 days / 4 phases per day. No fixed-seed public-dispatcher probe was authorized; runtime behavior is not re-probed.
## Evidence classes used here

- **source-verified** — direct read of current `src/` at audit time; proves presence, wiring and arithmetic, not runtime success.
- **committed-artifact** — a dated committed file; evidence of what was generated, not of today's behavior.
- **runtime-probed** — a fixed-seed public-dispatcher run; none were authorized here.
- **historical** — prior report content; cannot establish current status.
## Method

Source-first direct reads of current `src/`; no `bun test`, full check chain or live model provider; no fixed-seed dispatcher probe authorized. Runtime success is not claimed.
## Symbol verification

| Claim | Source | Evidence class | Result |
|---|---|---|---|
| Single `flower_cutter` catalog entry + exact crop scope | `catalog/data/equipment.json:741-766` | source-verified | present |
| `cut_flowers` in `EQUIPMENT_OPERATIONS` | `catalog/equipment.ts:29` | source-verified | present |
| `cut_flowers` in `WORK_ORDER_OPERATIONS` / `SPECIALTY_FOR_OPERATION` | `scheduler/work-orders.ts:16-45`, `scheduler/index.ts:234` | source-verified | absent — FC-01 |
| No-combine fallback at activation | `scheduler/machine-capability.ts:652-695` | source-verified | present |
| Per-cut crew/hours/cost published | `scheduler/capacity.ts#HAND_HARVEST_LABOUR:87-115` | source-verified | present |
| `stemCutRate` / worker-skill per-cut wage | engine grep | source-verified | absent — FC-03 |
| `mower` calibration only fires for `mow_forage` | `machinery-system.ts:1118` | source-verified | present — FC-04 |
| Tankless implement / tractor fuel authority | `equipment.json:751,765`, `machinery-system.ts#fuelCapacityFor/#workOrderFuelBurnL` | source-verified | present — FC-05 |
| Grade/cold-chain booking and survival | `crop-completion.ts`, `flower-contract.ts`, `flower-quality.ts` | source-verified | present |
| Resale/auction/lien/NAV | `machinery.ts#resaleValueAtCondition/#auctionRealisedGrossCents`, `lender.ts#lienSaleGuard`, `scoring.ts#computeNav` | source-verified | present |
| Per-cutter entity margin | `README.md:3-5`, `docs/reference/scripted-year-baseline.json` | committed-artifact | absent — FC-06 |

## What source-only evidence cannot establish

Dispatcher success, runtime idempotency and entity profitability are not claimed; committed artifacts are dated evidence only.

## Verdict

**Partially functional** — the flower enterprise and no-combine fallback are source-verified present; the advertised `cut_flowers` operation is not schedulable and the per-cut worker-skill/calibration-grade seams described by the prompt are not implemented. Economic viability is not evidenced.
