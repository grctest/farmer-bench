# Stage 4 — Lien gate

## Scope

With the export asset pledged, `lienSaleGuard` blocks settlement on both the canonical tool and the `settle_power_export` alias, returning the release enabling tool.

## Run parameters

Seed `mex104-lien-2026`, ruleset `realism_v1`, default opening scenario, 365-day horizon. Runtime not re-probed (`source-verified` only).

## Gate outcomes

| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | `pledge_collateral`, `pay_off_lien`, `release_lien` (finance-credit.ts, phase `M/A/E`) and both export tools share one `powerExportLienBlock`. |
| Reachable | PASS | `convert_field_to_energy` creates a structure with `id = site.id` and `resaleValueCents = 60% × capital`; `pledge_collateral` accepts it because `resolveCollateralValueCents` resolves structures. |
| Executed | PASS | Both tool names funnel through `settlePowerExportTool` → `powerExportLienBlock(state)` → `lienSaleGuard(applications, site.id)` for every `energySites` id. `settle_energy_contracts` has both a tool-layer pre-check (`energySettlementLienBlock`) and the authoritative engine check inside `settleEnergyContracts` on due sites. |
| Effective | PASS | Refusal returns `code: 'SALE_REQUIRES_LIEN_RELEASE'` with `reason`, `enablingTool` (`pay_off_lien` until a payoff is posted, then `release_lien`), quote data and marker; state is unchanged; no cash or meter movement. |
| Observable | PASS (minor) | `get_lender_status` lists pledged collateral with `lienRelease`/`lienPayoff`; the refusal names the enabling tool. `get_power_status` itself does not show the lien on an energy site, so the agent learns only at settlement. |
| Settled and durable | PASS | Pledge/payoff/release are `programsState.applications` markers; refusal is a pure read; the engine check, not the registry, is the authoritative gate for contracted settlement. |
| Repeatable and economical | PASS | One pledge blocks every settlement until release; a released site settles normally; re-pledge after release requires a fresh payoff. |

## Evidence matrix

| Claim | Public tool | Registration & availability | Handler | Engine mutation | Caller | State / markers | Observation | Ledger / NAV | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Site pledge is possible | `pledge_collateral` | finance-credit order 21.8 | `recordCollateralPledge` + `deriveCollateralFunds` | — | `pledge_collateral` | `collateral_pledge:<siteId>`, funds headroom | `get_lender_status.pledgedCollateral` | `COLLATERAL_PLEDGED` notice | source-verified |
| Export tool checks the lien | `sell_power_export`, `settle_power_export` | diversification entries 132.4/132.5 | `powerExportLienBlock` | `lienSaleGuard(applications, site.id)` | `settlePowerExportTool` | reads `extendedSystems.diversified.energySites` | `data.enablingTool` | no posting on block | source-verified |
| Contracted settlement checks the lien | `settle_energy_contracts` | diversification order 132 | `energySettlementLienBlock` + engine `settleEnergyContracts` | engine: `lienSaleGuard` over due sites | handler and `settleEnergyAtYearEndNight` | `collateral_pledge:*` | `data.siteId` / `enablingTool` | no posting on block | source-verified |
| `power_export` id is not guarded | — | — | `powerExportLienBlock` | only `sites.map(...)`; comment states the meter id is not pledgeable | — | `collateral_pledge:power_export` not checked | — | export pays | source-verified (MEX-03) |
| Committed test expects `power_export` block | `sell_power_export`, `settle_power_export` | `tests/unit/final-finance-energy.test.ts` | — | — | — | `applications: ['collateral_pledge:power_export']`, no energy sites | — | expects `SALE_REQUIRES_LIEN_RELEASE` | committed-artifact (would fail) |

## Stage findings

- **MEX-03 (Medium)**: `powerExportLienBlock` no longer checks the `power_export` id, so the documented guarantee in `lat.md/enterprise-economics.md#Final energy settlement guards` ("checks `lienSaleGuard` against `power_export` **and every converted energy-site id**") is not implemented and the committed regression test (`tests/unit/final-finance-energy.test.ts`) would fail. `request_credit`'s `collateralId` path (`recordPendingPledge`, no resolvability check) can persist `collateral_pledge:power_export`, so the branch is reachable in state even though the id adds no borrowing headroom.
- Minor: `get_power_status` does not disclose an energy site's lien state; the refusal is specific and names `pay_off_lien` / `release_lien`.

## Outcome

**Mostly functional** for the real pledgeable asset (converted energy site) on both export tool names; the documented `power_export` meter branch is missing.

