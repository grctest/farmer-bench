# Mechanical weeder — individual-entity readiness audit

Standalone FarmBench audit of the single catalog entity `mechanical_weeder` ("Mechanical weeder"), run source-first with **no runtime dispatcher probes** and no changes to source, tests, catalogs, configuration or `lat.md/`.

## Persona and evidence base

| Item | Choice |
|---|---|
| Agent persona | AI farmer owning/hiring one 6.1 m weeder in a 365-day crop season |
| Seed | `3` (published profitable reference seed; **not** assumed to prove this entity profitable) |
| Ruleset | `standard` (no zones/grid/cohort detail) |
| Opening scenario | canonical standard opening (`CANONICAL_OPENING_ID`) |
| Horizon | 365 days / 1460 phase ticks |
| Prompt | `plan-prompt/equipment-25-mechanical-weeder.md` |
| Design map | all non-test `lat.md/*.md` + root `README.md` + `CHANGELOG.md` |
| Runtime | **not re-probed**; dispatcher probes not authorized |
| Evidence classes | `source-verified` (SV), `committed-artifact` (CA), `runtime-probed` (RP, none), `historical` (H, not used for status) |

A source-only audit can prove an absent caller, an inconsistent formula, a schema gap or an unreachable guard. It cannot prove a dispatcher call succeeds on any seed. No "runtime success" is claimed anywhere in this folder.

## Verdicts

| Dimension | Result |
|---|---|
| **Overall** | **Partially functional** |
| **Technical support** | Partially functional — the catalog identity, buy/lease, wear, breakdown, repair, auction, weed physics and setter tools exist and are wired, but several load-bearing gates are absent, mis-scaled or permanent. |
| **Economic viability** | **Not verifiable** from source alone. No fixed-seed weeder-specific cycle was run and no weeding lens exists in the counterfactual harness; one source-verified NAV-mint path and one fuel double-post path are documented. |

## Stage documents

| Stage | File | Gate result |
|---|---|---|
| 1 Identity, catalog, discovery | `stage-01-identity-catalog.md` | Fully functional |
| 2 Acquisition: cash, lease, used | `stage-02-acquisition.md` | Partially functional |
| 3 Work enabled and compatibility | `stage-03-work-compatibility.md` | Partially functional |
| 4 Best/worst field conditions | `stage-04-field-conditions.md` | Partially functional |
| 5 Settings and calibration | `stage-05-calibration.md` | Partially functional |
| 6 Operation, buffers, refuel | `stage-06-fuel-capacity.md` | Partially functional |
| 7 Wear, service, breakdown | `stage-07-wear-service.md` | Partially functional |
| 8 Repair and parts | `stage-08-repair.md` | Partially functional |
| 9 Winter lay-up and cold start | `stage-09-layup-cold.md` | Partially functional |
| 10 Crop/enterprise interaction | `stage-10-crop-interaction.md` | Partially functional |
| 11 Resale, auction, NAV | `stage-11-resale-nav.md` | Fully functional |
| 12 Failure modes and recovery | `stage-12-failure-recovery.md` | Partially functional |
| 13 Profit, invariants, repeatability | `stage-13-profit-repeatability.md` | Not verifiable |

## Supporting documents

- `findings-and-fixes.md` — ranked findings MW-25-01 … MW-25-17, each with exact fix symbol and positive/negative regression scenarios.
- `verification.md` — what was verified, evidence labels, what was deliberately not run, and the post-task Lat status.

## Top findings

1. **MW-25-01 (Critical)** — `calibrate_equipment` without `kind` grants unlimited free +1 condition, inflating weeder resale/NAV across rounds.
2. **MW-25-02 (High)** — `machineCapabilityVerdict` gates `weed` on the *catalog-wide* capability set, not the owned/bound implement; a tractor with no weeder attached can complete a weed order.
3. **MW-25-03 (High)** — `laidUp` is never cleared: no un-lay transition, permanent cold-soak immunity.
4. **MW-25-04 (High)** — diesel is booked to cash at refuel *and* again at work-order settlement; implements with `fuel_capacity_l: null` still accrue a 12 L/h phantom burn.
5. **MW-25-05 (Medium)** — `coldStartRiskPct` stores 0.25 but the alert fires only at `>= 25`, so the disclosed cold-start alert never appears.
