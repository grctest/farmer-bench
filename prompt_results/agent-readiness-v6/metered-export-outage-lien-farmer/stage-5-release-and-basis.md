# Stage 5 — Release and basis

**Claim under test:** a posted payoff releases the lien, one metered settlement posts cash, and the same asset is valued once in the forced-liquidation basis.
**Verdict:** **Partially functional.** Payoff → release → one metered cash posting is source-supported, and the energy site structure is valued once in both NAV bases. But the ungated `settle_energy_contracts` cash path (MEX-04) can post the pledged site's revenue before release, and status/observation enabling tools stay stale (MEX-06).

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Public tool / exact schema | `pay_off_lien`, `release_lien` (`finance-credit.ts:995-1119, 895-993`), `sell_power_export`/`settle_power_export` | source-verified |
| Registration / availability predicate | Finance/markets tools, phase M/A/E, aliases share handlers via `creditAliasInvoke` | source-verified |
| Handler | `pay_off_lien` posts `cash` credit / `operating_loan` debit under `Collateral payoff <id>` and appends payoff marker; `release_lien` appends release marker; `settlePowerExport` posts `cash`/`other_income` | source-verified |
| Engine mutation | `programsState.applications` markers; `deriveCollateralFunds`/`nextCreditSequence` (`finance-credit.ts:929-990`); `settlePowerExport` meter reset (`power-system.ts:717-756`) | source-verified |
| Scheduler / Night caller | No Night payoff/release writer; `terminalSettlementPosting` (`season/attempt.ts`) posts terminal forced-basis payouts only | source-verified |
| Persisted state / invariants | Ledger once key `power-export-settlement:${year}:${seq}`; `accountBalanceCents` re-derives cash; scoring lien-agnostic (LC-16) | source-verified |
| Observation / alert | `LIEN_RELEASED` notice; `get_credit_status`; `get_power_status` `lastExportDay`/export quote; `get_nav_breakdown` reconciliation | source-verified |
| Ledger / NAV | One cash posting per meter-credit sequence; NAV reads the structure's condition-adjusted resale once; `FORCED_LIQUIDATION_HAIRCUTS.structures = 0.5` (`scoring.ts:1054-1057`) | source-verified |

## Complete trace (source-verified)

1. **Exposed.** `pay_off_lien` is described as "Pay the outstanding operating-line debt in full to obtain the posted payoff artifact that authorises release_lien" (`finance-credit.ts:998-1003`); `release_lien` records lender consent (L898-903). Both have aliases (`record_collateral_pledge`/`record_lien_release`) wired through `creditAliasInvoke`.
2. **Reachable.** `pay_off_lien` requires a recorded pledge (`NOT_PLEDGED` otherwise, L1020-1024), a positive operating-line balance (L1042-1047) and cash ≥ payoff (L1066-1077). On success it posts a balanced cash→operating_loan entry and appends `lien:payoff:<id>` (L1086-1119). `release_lien` then requires the pledge and payoff (`PAYOFF_REQUIRED` if absent, L930-940) and appends `lien:release:<id>` with a `LIEN_RELEASED` notice.
3. **Executed.** After release, `lienSaleGuard` reports `allowed`, and `settlePowerExportTool` proceeds to `settlePowerExport` (`diversification.ts:124`). `settlePowerExport` checks grid up (L659-669), the once guard (L673-692), and a positive quote (L693-702), then posts cash debit / other_income credit under the once key (L703-716).
4. **Effective.** Exactly one `power-export-settlement:${yearIndex}:${creditSequence}` posting; the meter is zeroed and `exportedKwh`, `exportCreditCents`, `exportCreditTotalCents`, `lastExportYearIndex`, `lastExportDay`, `lastExportSequence` are persisted (`power-system.ts:717-756`). `finance.cashCents` is derived from the ledger (L723-725), so a replay cannot mint cash.
5. **Observable and recoverable.** The blocked export returns the quote and release hint; the settled export returns `creditCents`, `accumulatedExportKwh`, `lastExportDay`. `get_power_status` publishes `lastExportDay` and `exportQuote`.
6. **Settled and durable.** `computeNav` (`scoring.ts:1032`) prices `state.structures` once with a condition write-down (`structures` bucket L790-791); `convertFieldToEnergy` registers the site as a structure with `id = site.id`, `resaleValueCents = capital × 0.6` (`diversified-enterprises.ts:800-810`). `infrastructureAssetNavCents` and decommission payables are explicitly kept out of the NAV sums because they are already inside `structures`/`obligations` (lat.md/scoring.md). `forcedLiquidationNav` applies `FORCED_LIQUIDATION_HAIRCUTS.structures = 0.5`; scoring is lien-agnostic (LC-16), so pledging changes neither basis. The `navDeltaCentsPerAcre` figure in `get_enterprise_status` is advisory only — it has no scoring caller.
7. **Repeatable and economical.** The once key is year+sequence keyed, so a second season's meter credits settle anew; a replay of the same sequence is `ALREADY_SETTLED`. Terminal payout only on the forced basis (`season/attempt.ts#terminalSettlementPosting`). Technical support source-verified; economic viability not re-probed.

## Gaps at this stage

- **MEX-04 (High)** — the ungated `settle_energy_contracts` posts the pledged site's contracted revenue and credits the export meter before release, so the "one metered settlement posts cash [after release]" premise is not enforced across all sale outlets. Every sale outlet must enforce the same gate (prompt §3 "Effective"), and this one does not.
- **MEX-06 (Low)** — after (or before) release, the `energyExport` observation slice (`observe-views.ts:1799`) and `get_power_status` (`operations.ts:1030`) still advertise `settle_power_export`; during an outage that call returns `GRID_DOWN`, and while pledged it returns `SALE_REQUIRES_LIEN_RELEASE`. The agent is not told the next enabling tool from observed state.

**Evidence class for all source claims above: source-verified.** No runtime claim is made.
