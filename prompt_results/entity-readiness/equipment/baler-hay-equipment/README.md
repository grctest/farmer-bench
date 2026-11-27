# Baler + hay equipment — agent-readiness audit index

Scope: the single `baler_hay_equipment` machine (`Baler + hay equipment`), baler/T1, 75 hp, 1.5 m, catalog-derived, bale_straw / bale_forage, 7 days lead, prices 3,500,000 / 1,837,500 / 78,750 cents; starting state: No starting-fleet row; used-basis finding S2 applies.. Read-only, source-first audit. Source, tests, catalogs, config, `lat.md/` and sibling audit folders were not modified.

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
| 1 Identity, catalog and acquisition | `stage-01-identity-catalog-acquisition.md` | Source-verified; see stage gate matrix and notes |
| 2 Work enabled and compatibility | `stage-02-work-enabled-compatibility.md` | Source-verified; see stage gate matrix and notes |
| 3 Best and worst field conditions | `stage-03-field-conditions.md` | Source-verified; see stage gate matrix and notes |
| 4 Settings, moisture and calibration | `stage-04-settings-moisture-calibration.md` | Source-verified; see stage gate matrix and notes |
| 5 Operation, capacity, buffers and refuel | `stage-05-operation-capacity-refuel.md` | Source-verified; see stage gate matrix and notes |
| 6 Wear, service and breakdown | `stage-06-wear-service-breakdown.md` | Source-verified; see stage gate matrix and notes |
| 7 Repair and parts | `stage-07-repair-parts.md` | Source-verified; see stage gate matrix and notes |
| 8 Winter lay-up and cold start | `stage-08-winter-layup-cold-start.md` | Source-verified; see stage gate matrix and notes |
| 9 Interaction with the forage enterprise it serves | `stage-09-forage-enterprise-loop.md` | Source-verified; see stage gate matrix and notes |
| 10 Resale, auction and NAV | `stage-10-resale-auction-nav.md` | Source-verified; see stage gate matrix and notes |
| 11 Failure modes and recovery | `stage-11-failure-modes-recovery.md` | Source-verified; see stage gate matrix and notes |
| 12 Profit, invariants and repeatability | `stage-12-profit-invariants-repeatability.md` | Source-verified; see stage gate matrix and notes |

## Other deliverables

- `findings-and-fixes.md` — severity-ranked findings with exact file/symbol fixes and positive/negative regression scenarios.
- `verification.md` — evidence classes, gate coverage, claim classification, verdicts and explicit non-claims.
