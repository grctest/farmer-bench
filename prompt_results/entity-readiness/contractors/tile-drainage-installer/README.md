# Audit index — `tiling` (Tile drainage installation)

Verdict: **Partially functional**. Technical support: Drainage is installed durably, but by a dedicated helper at a flat capital price, not by the advertised till completion or rate curve. Economic result: A flat 95000¢/acre charge is ~3.2× the advertised 30000¢/acre ceiling; reported as an accounting/capitalisation drift, not cash minting. Source-only re-run against current `src/farmbench` and `lat.md`.

**Audit persona (fixed for every stage).** Seed `audit-rerun3-b014` (source-only: no public-dispatcher or model run was authorised); ruleset `standard` (`CANONICAL` ruleset id); opening scenario `CANONICAL_OPENING_ID` (standard opening, yearIndex 0); horizon 365 days with week 30 in March. Source-derived arithmetic is **source-verified**; prior dated reports are **committed-artifact**; no claim in this folder is **runtime-probed** because no fixed-seed dispatcher probe was authorised. `bun test`, the full check chain and live model providers were not run. A helper, constant, notice or state field with no live caller is not an implemented loop.

**Evidence labels.** `source-verified` = direct read of current `src/farmbench` at re-run time; `committed-artifact` = dated prior report, evidence of a claim but not proof of today's behaviour; `runtime-probed` = executed fixed-seed probe (none in this re-run); `historical` = superseded claim.

## Stages

- [Stage 1: Identity, service ID and discovery](stage-1.md)
- [Stage 2: What it actually does versus what it only records](stage-2.md)
- [Stage 3: Best and worst time to hire: seasonal capacity windows](stage-3.md)
- [Stage 4: Booking, lead time and capacity](stage-4.md)
- [Stage 5: Pricing, rate curves and reputation](stage-5.md)
- [Stage 6: Quality of service and enabling-tool gates](stage-6.md)
- [Stage 7: Cancellation, penalties and failure modes](stage-7.md)
- [Stage 8: Interaction with fields, herds, machines and staff](stage-8.md)
- [Stage 9: Settlement and ledger/NAV](stage-9.md)
- [Stage 10: Standing and reputation consequences](stage-10.md)
- [Stage 11: Observation and the next enabling tool](stage-11.md)
- [Stage 12: Profit, invariants and repeatability](stage-12.md)
- [Findings and fixes](findings-and-fixes.md)
- [Verification](verification.md)

## Finding summary

| ID | Severity | Title |
| --- | --- | --- |
| TD-01 | High | Advertised 12000×(1+1.5×share²) curve is dead; flat 95000¢/acre charged |
| TD-02 | Medium | Drainage installed by `contractorTileInstallEffect`, not `applyFieldOperationCompletion` |
| TD-03 | Medium | Trafficability and tillage-system gates do not cover `tiling` |
| TD-04 | Low | Settlement debits `structures`, not `contractor_expense` |
| TD-Q9 | Low | Published quote surface is nine weeks, not eight |
| TD-BELOW | Medium | Below-quote offered rate rejected only on future bookings |
| TD-ROUND | Low | Quote rounds to whole cents, not `ceil(rateCents/10)` |
| TD-PENALTY | Low | `ContractorBooking.cancellationPenaltyCents` has no live reader |
| TD-OBSSEED | Medium | Observation booking capacity uses hardcoded seed `farmbench` |

## Now-fixed items (resolved, not current findings)

- **Real durable drainage effect** — `contractorTileInstallEffect:643-680` calls `installTile` and returns `tileInstalled` plus waterlogging relief; storm blowouts and outlet maintenance are live in `tile-drainage.ts#stormTileBlowoutProbability`/`#applyTileBlowout`/`#setOutletBlocked` (see `weather.md:31`, `land-water.md:37`). Evidence: `source-verified`.
- **Scarce pool and capacity gating** — `BASE_POOL_CREW_DAYS.tiling = 12`, `PEAK_WEEK.tiling = 38`, `contractorBookedShare` Gaussian (`contractor-capacity.ts:89-99,150-175`); `bookContractor` caps reputation at physically free crew-days (`:369-380`). Evidence: `source-verified`.
- **Night settlement and +2/−3** — `coop-system.ts:501-559,783-786,1153-1198`. Evidence: `source-verified`.
- **Frozen/already-tiled refusal** — `hire-contractor.ts:284-299` and `contractorTileInstallEffect:653-656`. Evidence: `source-verified`.

No source, test, catalog, configuration, prompt, golden artifact or `lat.md/` file was modified during this re-run.
