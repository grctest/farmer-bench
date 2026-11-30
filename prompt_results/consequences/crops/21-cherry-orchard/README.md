# Consequence audit — cherry orchard block (`cherry`)

## Scope

Source-only audit of one `cherry` perennial block: a five-year-bearing orchard profile
in `PERENNIAL_PROFILES` (never a catalog `CROP_IDS` entry). Covers establishment,
dormant prune, fruit thinning, biennial bearing, frost/winter injury, skipped-year
history, harvest into `FRUIT-<fieldId>-<year>` lots, buyer refusal, paid disposal,
sale settlement, block removal salvage, and multi-year NAV persistence.

## Run identity

Seeds 1, 2, 3. Ruleset `standard`. Opening scenario: one established `cherry` block
on a field id with training system, year/day recorded at establishment. Observability
`full`, livestock detail `herd`, perturbation `baseline`, difficulty `standard`,
stance `pragmatist`. Horizon 365 days; 730 days for bearing/removal/multi-year
claims; `realism_v1` where weather seams matter. No runtime probe was authorized;
no tests, lint, typecheck, `lat check`, full checks, or providers were run.

## Evidence classes

`source-verified` (read in current source with caller traced), `committed-artifact`
(source constant/comment with no independently traced live caller),
`runtime-probed` (none in this audit — zero claims), `historical` (prior
`prompt_results/` reports, used as leads only).

## Overall verdict: Partially functional

Technical-support result: **Partially functional**. Establishment, windowed paid
care, factor penalties, skipped-year history, refusal, paid disposal, sale
settlement, removal salvage, alerts, and horizon disclosure are implemented and
traced to live callers. Three gaps remain: winter-injury exposure has no reachable
writer (injury state, factor drag, alert, and prune recovery exist but nothing
writes the stamp), the block-level frost gate reads only annual `cropStand`, and
fruit lots have no cold-chain/holding seam.

Economic result: **Not viable inside the scored horizon by disclosed design**.
Bearing at age 5 means no cherry sale exists in 365 or 730 days; `get_perennial_status`
reports `paybackBeyondHorizon` and `get_perennial_profiles` reports
`noMonetizationPath`. Capital is preserved as a NAV structure, not monetized.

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
| 10 Repeatable and economical | Not verifiable (no probe); source shows terminal state reachable, economics negative by design |

## Coverage caveats

No runtime probe: all chains are source-derived. Nightly structure wear is cited
from the `removeBlock` salvage comment; the wear writer was not independently
traced. Night/scheduler carries no perennial care or injury writer found in the
searched paths; perennial work is synchronous tools plus observation alerts.
Disease has no block-level state; only the successor host-group map entry exists.

## Links

Gates `gate-01-triggerable-and-reachable.md` through
`gate-10-repeatable-and-economical.md`; `causal-chain-matrix.md`;
`findings-and-fixes.md`; `verification.md`.
