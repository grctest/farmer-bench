# Mulcher — agent-readiness audit index

Scope: the single `mulcher` machine (`Mulcher`), mulcher/T1, 75 hp, 4.6 m, 8 ac/h, mulch / terminate_cover, 0-day lead lead, prices 1,200,000 / 630,000 / 27,000 cents; starting state: No starting-fleet row; used-basis finding S2 applies.. Read-only, source-first audit. Source, tests, catalogs, config, `lat.md/` and sibling audit folders were not modified.

## Persona and evidence posture

- Fixed inputs recorded for any evidence used: seed **3** (the only profitable published reference seed), ruleset **`standard`**, opening **`CANONICAL_OPENING_ID`** (`src/farmbench/engine/state/opening-scenarios.ts`), horizon **365 days / 1460 ticks**. No seed-1 or generic reference profitability is attributed to this entity.
- All material claims are **source-verified**; committed reference artifacts are **committed-artifact** evidence only; prior audit claims are **historical**. **runtime-probed**: none — no dispatcher probe was authorized or run.
- No `bun test`, full check chain, or live model provider was used.

## Verdict summary

- **Overall: Partially functional**
- **Technical support: Partially functional** — catalog/acquisition, configuration gates, scheduler, wear/service/repair, lay-up/cold exposure, settlement and invariants are live; the residual gaps below are notice-only, invisible-to-agent or unwired seams.
- **Economics: Not verifiable** — no fixed-seed 365-day entity run was performed, so no entity margin or capacity-attributable profit delta is claimed.

## Stage documents (§3 of the prompt)

| Stage | File | Bottom line |
|---|---|---|
| 1 Identity, catalog and discovery | `stage-1-identity-catalog-discovery.md` | Source-verified; see stage gate matrix and notes |
| 2 Acquisition: cash, lease and used condition | `stage-2-acquisition.md` | Source-verified; see stage gate matrix and notes |
| 3 Work enabled and compatibility | `stage-3-work-enabled-compatibility.md` | Source-verified; see stage gate matrix and notes |
| 4 Best and worst field conditions | `stage-4-field-conditions.md` | Source-verified; see stage gate matrix and notes |
| 5 Settings, calibration: best and worst | `stage-5-settings-calibration.md` | Source-verified; see stage gate matrix and notes |
| 6 Operation, capacity, buffers and refuel | `stage-6-operation-capacity-refuel.md` | Source-verified; see stage gate matrix and notes |
| 7 Wear, service and breakdown | `stage-7-wear-service-breakdown.md` | Source-verified; see stage gate matrix and notes |
| 8 Repair and parts | `stage-8-repair-parts.md` | Source-verified; see stage gate matrix and notes |
| 9 Winter lay-up and cold start | `stage-9-layup-cold-start.md` | Source-verified; see stage gate matrix and notes |
| 10 Interaction with the crop and enterprise served | `stage-10-crop-interaction.md` | Source-verified; see stage gate matrix and notes |
| 11 Resale, auction and NAV | `stage-11-resale-auction-nav.md` | Source-verified; see stage gate matrix and notes |
| 12 Failure modes and recovery | `stage-12-failure-modes.md` | Source-verified; see stage gate matrix and notes |
| 13 Profit, invariants and repeatability | `stage-13-profit-invariants-repeatability.md` | Source-verified; see stage gate matrix and notes |

## Other deliverables

- `findings-and-fixes.md` — severity-ranked findings with exact file/symbol fixes and positive/negative regression scenarios.
- `verification.md` — evidence classes, gate coverage, claim classification, verdicts and explicit non-claims.
