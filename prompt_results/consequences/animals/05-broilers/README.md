# Consequence audit - broilers

Fresh audit of the `broiler` enterprise (`meat-chicken`, `manure`) plus the shared
systems it strictly couples to: housing, ration, reserves, disease, species
husbandry, processing, the authoritative sale gate, ledger and scoring. Prior
audits in this folder were treated as historical leads only and are re-adjudicated
in `findings-and-fixes.md`.

## Run identity

| Field | Value |
|---|---|
| Seed | `1` (repeats `2`, `3` specified; no runtime draws made) |
| Ruleset | `standard` |
| Opening scenario | standard diversified farm; opening `LIVESTOCK` contains only `H-001` layer, so the broiler batch is established through `buy_livestock` (and optionally `manage_poultry`) |
| Observability / livestock detail | `full` / `herd` (sentinel cap bounds per-bird claims above 250) |
| Perturbation / difficulty / stance | `baseline` / `standard` / `pragmatist` |
| Horizon | 365 days; 730 days for batch carry-over; `realism_v1` noted only where the natural HPAI draw matters |
| Runtime | **not re-probed** - source-only audit; no dispatcher probe, test, lint, typecheck or provider was run |

## Evidence classes

- **source-verified** - read directly in current source (`file#symbol`).
- **committed-artifact** - published in `lat.md/` or catalog JSON.
- **runtime-probed** - none in this run.
- **historical** - prior prompt/audit text, used only as a lead.

No material claim below is runtime-probed. Arithmetic (temperatures, caps, FCR
ranges) is source-derived and labelled as such.

## Overall verdict

**Partially functional.** Technical support: the purchase, housing-cap,
disease/quarantine, ration-phase, heat, mortality, processing, sale-gate and
ledger paths exist and are wired; the batch bookkeeping and brooder upkeep seams
are not coherent (findings H1, H2, M3-M6). Economic result: `meatChickenGrade`
and processor acceptance are state-derived, but the FCR grade leg is unreachable
from every live FCR producer and the hatchery cost is never carried into herd
value, so the broiler economics are only partially closed.

Severity counts (this audit, including re-adjudicated prior findings):
Critical 0 - High 2 - Medium 5 - Low 6.

## Files

`gate-01-triggerable-and-reachable.md` ... `gate-10-repeatable-and-economical.md`,
`causal-chain-matrix.md`, `findings-and-fixes.md`, `verification.md`.

## Coverage caveats

- No broiler exists at opening; every herd/batch id in a real run is generated
  (`herd-<n>`, `BATCH-<herdId>-<year>-<day>-<n>`), so none are invented here.
- Per-bird claims above the sentinel cap (`SENTINEL_SAMPLE_CAP` 250) are bounded
  by the published sentinel/distribution fallback, not exercised.
- The natural poultry HPAI draw exists only under `realism_v1`
  (`poultryHpaiDrawEnabled`); under `standard` HPAI is operator-ordered.
- Runtime outcomes over 365/730 days are source-derived only.
