# Consequence audit — strawberry planting block (`strawberry`)

## Scope

Source-only audit of one `strawberry` perennial block: the only one-year-bearing
profile in `PERENNIAL_PROFILES` (never a catalog `CROP_IDS` entry), whose
yield/price band is tagged `FAST_BEARING_PERENNIAL_PROVISIONAL` with a register
tolerance haircut. Covers establishment, dormant prune, thinning, first-year
harvest, provisional lot valuation, frost/winter injury, skipped-year history,
buyer refusal, paid disposal, sale settlement, block removal salvage, and
second-season persistence.

## Run identity

Seeds 1, 2, 3. Ruleset `standard`. Opening scenario: one established `strawberry`
block on a field id with training system, year/day recorded at establishment.
Observability `full`, livestock detail `herd`, perturbation `baseline`, difficulty
`standard`, stance `pragmatist`. Horizon 365 days; 730 days for stand-loss and
second-season claims; `realism_v1` where weather seams matter. No runtime probe
was authorized; no tests, lint, typecheck, `lat check`, full checks, or providers
were run.

## Evidence classes

`source-verified` (read in current source with caller traced), `committed-artifact`
(source constant/comment with no independently traced live caller),
`runtime-probed` (none in this audit — zero claims), `historical` (prior
`prompt_results/` reports, used as leads only).

## Overall verdict: Partially functional

Technical-support result: **Partially functional**. One-year bearing, windowed paid
care, factor penalties, skipped-year history, provisional haircut with disclosure,
refusal, paid disposal, sale settlement, removal salvage, alerts, and register
tolerance are implemented and traced to live callers. Three gaps remain:
winter-injury exposure has no reachable writer (state, factor drag, alert, and
prune recovery exist but nothing writes the stamp), the block-level frost gate
reads only annual `cropStand`, and fruit lots have no cold-chain/holding seam.

Economic result: **Conditional on the provisional band**. A first-year harvest is
reachable and settles at haircut book value (50 pct fallback from register
tolerance), but the yield/price basis is a plan-supplied estimate pending a sourced
variety trial, disclosed pre-commitment by `get_perennial_profiles` and re-disclosed
on every lot and sale. No caller can reclaim the unhaircut value.

## Gate table

| Gate | Verdict |
|---|---|
| 01 Triggerable and reachable | Partially functional |
| 02 Immediate and stateful | Fully functional |
| 03 Progressive and bounded | Fully functional |
| 04 Propagating | Partially functional |
| 05 Persistent | Fully functional |
| 06 Observable and actionable | Fully functional |
| 07 Recoverable at real cost | Partially functional |
| 08 Valued and refused correctly | Fully functional |
| 09 Settled and durable | Fully functional |
| 10 Repeatable and economical | Not verifiable (no probe); source shows second season reachable, economics provisional |

## Coverage caveats

No runtime probe: all chains are source-derived. The provisional haircut is a
tolerance-derived discount, never a calibrated quote. Night/scheduler carries no
perennial care, injury, or stand-loss writer found in the searched paths. Disease
and stand decline have no block-level state; only the successor host-group map
entry exists.

## Links

Gates `gate-01-triggerable-and-reachable.md` through
`gate-10-repeatable-and-economical.md`; `causal-chain-matrix.md`;
`findings-and-fixes.md`; `verification.md`.
