# Pasture and grazing-lease farmer — agent readiness audit (v6)

**Persona:** grass renter. Edge is leased forage: pasture by acre or AUM, rotation within rest/residual rules, stocking discipline.
**Assigned prompt:** `prompts/scenario-prompts/81-pasture-grazing-lease-farmer.md`

**Verdict: Partially functional.**
- Technical support: pasture leasing, paddock establishment, rotation/rest/residual checks, grazing intake and stocking pressure are wired into the Night tick and ledger. Pasture intake debits fields sequentially while stocking density aggregates all grazeable acres, `lease_pasture` hides its clamped inputs, and paddocks have a hard cap with no removal path.
- Economic result: **not established** (source-only).

## Audit basis
- Seed / ruleset / opening / horizon: documented `--seed 1`, `realism_v1`, default opening, 365 days; detail `individual` by default. No runtime probe.
- Docs: all non-test `lat.md` files (frontend out of scope), `README.md`, `CHANGELOG.md`.
- Source: `leasesToolEntries`, `housingToolEntries`, `fieldWorkToolEntries` → `grazing.ts`/`housing-grazing.ts` → `livestock-tick-helpers.ts#pastureIntake` → Night `advanceHerdForTick` → observation → ledger/NAV → invariants.

## Stages
| # | Stage | Verdict | Document |
|---|---|---|---|
| 1 | Orientation | fully functional | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 | Leasing | partially functional | [stage-2-leasing.md](stage-2-leasing.md) |
| 3 | Rotation and enabling | fully functional | [stage-3-rotation-enabling.md](stage-3-rotation-enabling.md) |
| 4 | Growth and recovery | fully functional | [stage-4-growth-recovery.md](stage-4-growth-recovery.md) |
| 5 | Stocking | partially functional | [stage-5-stocking.md](stage-5-stocking.md) |
| 6 | Reserves and condition | fully functional | [stage-6-reserves-condition.md](stage-6-reserves-condition.md) |
| 7 | Profit and repeatability | not verifiable (economic) | [stage-7-profit-repeatability.md](stage-7-profit-repeatability.md) |

## Findings (ranked; detail in [findings-and-fixes.md](findings-and-fixes.md))
| Id | Rank | Finding | Owner symbol |
|---|---|---|---|
| PG-1 (F1) | Medium | `pastureIntake` debits fields sequentially and stops once demand is met, while stocking density aggregates all grazeable `pastureAcres` - so a second field can dilute the overstock reading without feeding anything | `src/farmbench/engine/livestock-tick-helpers.ts#pastureIntake`, `src/farmbench/engine/housing-grazing.ts#stockingDensityAuHa` |
| PG-2 (F2) | Low | `lease_pasture` returns an empty `ignoredArgs` even though it clamps caller rates and overrides caller acres with the bound field's acres | `src/farmbench/tools/registry/leases.ts` (`lease_pasture`) |
| PG-3 (F3) | Medium | The 65th paddock is refused with `RECORD_CAP_EXCEEDED` and there is no paddock removal path, so a long run locks out new paddocks | `src/farmbench/engine/housing.ts#establishPaddock` (line ~549), `src/farmbench/tools/registry/housing.ts#establish_paddock` |

Confirmed at current owners: `manureHandlingEconomics` lives in `grazing.ts:817`, not `housing-grazing.ts`. No prior finding was confirmed resolved. See [verification.md](verification.md).
