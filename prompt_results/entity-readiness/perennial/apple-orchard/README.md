# Audit index — Apple orchard block (`apple`)

Overall verdict: **Partially functional**. Technical support is substantial but documentation-level gaps remain; economic viability is **not established** and an in-year apple sale is impossible inside 365 days.

Full rewrite against current source (HEAD `b170effb`; `perennial-blocks.ts` mtime 2026-11-28 18:46). Every claimed gap was re-derived from `src/`; findings that no longer reproduce are **NOW FIXED** and excluded from the open count.

Persona (analytical): seed `audit-batch-044`, ruleset `standard`, standard opening (empty field; `wellbeing` seam absent unless stated), horizon 365 days + second-year replay. Evidence **source-verified** = direct read of current `src/`; **committed-artifact** = prior dated pack (IDs only); **runtime-probed = none** (no dispatcher probe, `bun test`, check chain or live model authorized).

## Entity scope

`PERENNIAL_PROFILES.apple` (`engine/perennial-blocks.ts:37-52`): 900 chill hours, dormant 350–70 (wrap), thinning 100–160, bearing at 4 years, 1,800,000¢/acre establishment, biennial 0.18, 20,000 lb/acre at 45¢/lb. Orchard ids are absent from `CROP_IDS`, so no `plant_crop` path accepts one.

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

**3 open (0 Critical, 0 High, 0 Medium, 3 Low), 4 now fixed.** P-07 is an economic/disclosure fact, not a code defect.

Top open findings: P-05 (`blockStructureId` module-private), P-06 (stale 'age-based salvage' premise), P-08 (stale 'undepreciated NAV' premise). All three are documentation/symbol-exposure drift; none blocks the loop.

## Now-fixed items

- **P-01 (was Critical):** registry rejects `yieldScore` outside finite 0–1 (`tools/registry/perennial-blocks.ts:407-418`).
- **P-02 (was High):** `recordBlockYield` now clamps stored score with `Math.min(1, ...)` (`engine/perennial-blocks.ts:453`); harvest factor can exceed 1 but persists bounded.
- **P-03 (was Medium):** `crop_id` alias now handled (`tools/registry/perennial-blocks.ts:203`).
- **P-04 (was Medium):** owner-hour no-op without the `wellbeing` seam is now **disclosed** by `ownerHourGateDisclosure` (`tools/registry/perennial-blocks.ts:89-107`, published at `:472`).

## Supporting documents

`findings-and-fixes.md`, `verification.md`.

## Renewal — current status (2026-11-30, current-source trace)

- **Verdict: Partially functional.**
- **Core gap:** No in-horizon monetisation for apple: `PERENNIAL_PROFILES.apple.bearingAgeYears = 4` and `harvestBlock` returns `NOT_BEARING` while age < 4; source-derived, not runtime-probed. A second gap is the NAV stand basis (`computeNav` via `perennialStandValueCents`) versus the structure-resale credit at `removeBlock`.
- **Resolved since prior audit:** 4 finding groups; current symbols listed in `findings-and-fixes.md`.
- **Open:** 2 finding group(s): P-07; CH-06/P-08.
- Evidence: **source-verified** = direct read of current `src/farmbench`; **committed-artifact** = dated design/prior-pack claim; **runtime-probed = none**. No live model provider, `bun test`, full check chain or fixed-seed dispatcher run was performed.
