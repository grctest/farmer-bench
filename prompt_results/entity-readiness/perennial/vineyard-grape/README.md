# Audit index — Grape vineyard block (`grape`)

Overall verdict: **Partially functional**. Technical support is substantial with documentation-level gaps; economic viability is **not established** and an in-year grape sale is impossible inside 365 days.

Full rewrite against current source (HEAD `b170effb`; `perennial-blocks.ts` mtime 2026-11-28 18:46). Every gap re-derived from `src/`; items that no longer reproduce are **NOW FIXED**.

Persona (analytical): seed `audit-batch-044`, ruleset `standard`, standard opening (empty field; `wellbeing` seam absent unless stated), horizon 365 days + second-year replay. Evidence **source-verified** = direct read of current `src/`; **committed-artifact** = prior dated pack (IDs only); **runtime-probed = none**.

## Entity scope

`PERENNIAL_PROFILES.grape` (`engine/perennial-blocks.ts:53-68`): 700 chill, dormant 345–60, thinning 110–170, bearing 3y, 2,200,000¢/ac establishment, biennial 0.07, 8,000 lb/ac @80¢. Orchard ids absent from `CROP_IDS`; no `plant_crop` path accepts one.

## Stage verdicts

| Stage | Document | Verdict | Open findings |
|---|---|---|---|
| 1 Identity/catalog/discovery | `stage-01-identity-catalog-discovery.md` | Fully functional | P-07 (disclosure) |
| 2 Establishment/block creation | `stage-02-establishment-block-creation.md` | Fully functional | — |
| 3 Training system/crop load | `stage-03-training-system-crop-load.md` | Fully functional | — |
| 4 Dormant pruning/annual work | `stage-04-dormant-pruning-annual-work.md` | Fully functional | — |
| 5 Maturation/bearing gate | `stage-05-multi-year-maturation-bearing-gate.md` | Fully functional | P-07 (disclosure) |
| 6 Yield-factor mechanics | `stage-06-yield-factor-mechanics.md` | Fully functional | — |
| 7 Harvest and grade | `stage-07-harvest-and-grade.md` | Fully functional | P-07 (disclosure) |
| 8 Sale and outlet gates | `stage-08-sale-and-outlet-gates.md` | Fully functional | — |
| 9 NAV/value/removal | `stage-09-nav-value-and-removal.md` | Partially functional | P-05, P-06, P-08 |
| 10 Alerts and observation | `stage-10-alerts-and-observation.md` | Fully functional | — |
| 11 Failure modes/recovery | `stage-11-failure-modes-and-recovery.md` | Fully functional | — |
| 12 Profit/invariants/repeatability | `stage-12-profit-invariants-repeatability.md` | Partially functional | P-07 (disclosure) |

## Finding count

**3 open (all Low), 4 now fixed.** P-07 is an economic/disclosure fact, not a code defect.

Top open: P-05 (`blockStructureId` private), P-06 (stale 'age-based salvage' premise), P-08 (stale 'undepreciated NAV' premise).

## Now-fixed items

- **P-01 (Critical):** `tools/registry/perennial-blocks.ts:407-418` validates `yieldScore`.
- **P-02 (High):** `engine/perennial-blocks.ts:453` clamps stored score with `Math.min(1, ...)`.
- **P-03 (Medium):** `crop_id` alias handled at `tools/registry/perennial-blocks.ts:203`.
- **P-04 (Medium):** owner-hour no-op disclosed by `ownerHourGateDisclosure` (`:89-107`, published `:472`).

## Supporting documents

`findings-and-fixes.md`, `verification.md`.

## Renewal — current status (2026-11-30, current-source trace)

- **Verdict: Partially functional.**
- **Core gap:** No in-horizon monetisation for grape: `PERENNIAL_PROFILES.grape.bearingAgeYears = 3` and `harvestBlock` returns `NOT_BEARING` while age < 3; source-derived, not runtime-probed. A second gap is the NAV stand basis (`computeNav` via `perennialStandValueCents`) versus the structure-resale credit at `removeBlock`.
- **Resolved since prior audit:** 4 finding groups; current symbols listed in `findings-and-fixes.md`.
- **Open:** 2 finding group(s): P-07; CH-06/P-08.
- Evidence: **source-verified** = direct read of current `src/farmbench`; **committed-artifact** = dated design/prior-pack claim; **runtime-probed = none**. No live model provider, `bun test`, full check chain or fixed-seed dispatcher run was performed.
