# Stage 4 — Lien gate

**Claim under test:** with the export asset pledged, `lienSaleGuard` blocks settlement on both the canonical tool and the `settle_power_export` alias, returning the release enabling tool.
**Verdict:** **Partially functional.** The two export names do share one guard and one handler (resolved cross-lens fix present), but (a) the guard hardcodes `release_lien` instead of `lienSaleGuard`'s correct first tool, (b) the advertised `power_export` collateral id cannot be pledged, and (c) most importantly, **the tool that actually posts the pledged site's cash (`settle_energy_contracts`) has no lien gate at all** — MEX-04, High.

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Public tool / exact schema | `sell_power_export` / `settle_power_export` (order 132.4/132.5), `settle_energy_contracts` (order 132), `pledge_collateral` / `record_collateral_pledge`, `pay_off_lien`, `release_lien` / `record_lien_release` (`diversification.ts`, `finance-credit.ts`) | source-verified |
| Registration / availability predicate | All are domain `markets`/`finance`, phase M/A/E; no hidden prerequisite; aliases share handlers via `creditAliasInvoke` (`finance-credit.ts:1423-1427`) | source-verified |
| Handler | `settlePowerExportTool` (`diversification.ts:98-143`) applies `powerExportLienBlock` (L82-95); `lienSaleGuard` → `lienSaleDecision` (`lender.ts:844-871`); `release_lien` handler (`finance-credit.ts:904-992`); `settle_energy_contracts` handler (`diversification.ts:267-295`) has **no** guard | source-verified |
| Engine mutation | `pledge_collateral` appends `lien:pledge:<id>` via `recordCollateralPledge`; `pay_off_lien` appends `lien:payoff:<id>` and posts cash→operating_loan (`finance-credit.ts:1086-1119`); `release_lien` appends `lien:release:<id>`; blocked export returns unchanged state | source-verified |
| Scheduler / Night caller | Lien markers are read from `programsState.applications` at dispatch time; no Night writer creates them | source-verified |
| Persisted state / invariants | `programsState.applications` pledge/payoff/release markers; `isCollateralPledged`/`hasLienPayoff`/`hasLienRelease`/`lienSaleDecision` (`lender.ts:820-871`); scoring is lien-agnostic (LC-16) | source-verified |
| Observation / alert | `SALE_REQUIRES_LIEN_RELEASE` with `enablingTool`; `get_credit_status`/`get_upcoming_obligations` (finance tools); `lienSaleStatusForLot` lot badge (`lender.ts:893-914`) | source-verified |
| Ledger / NAV | Blocked export posts no ledger entry; released export posts cash/other_income once (stage 5); pledged structure still counted once in NAV | source-verified |

## Complete trace (source-verified)

1. **Exposed.** `sell_power_export` and `settle_power_export` are both registered in `diversificationToolEntries`. The exporter's comment at `diversification.ts:76-81` states the gate "applies to both metered-export tools" because "export cash is a sale of pledged collateral". `pledge_collateral`, `pay_off_lien`, `release_lien` and their aliases are in `finance-credit.ts` (orders 21.8-21.92, 21.92 etc.). `lienSaleGuard` is imported once in `diversification.ts:39`.
2. **Reachable.** No prerequisite hides the guard. An agent pledges a converted energy-site structure id (`ENERGY-...`), which is resolvable collateral (`resolveCollateralValueCents` finds it in `state.structures` with `resaleValueCents = capital × 0.6 > 0`, `diversified-enterprises.ts:808`). `pledge_collateral` succeeds and appends the pledge marker (`finance-credit.ts:858-891`).
3. **Executed.** `powerExportLienBlock` collects `['power_export', ...sites.map(s=>s.id)]`, maps each through `lienSaleGuard(applications, collateralId)`, and returns the first blocked check (`diversification.ts:85-95`). `lienSaleGuard` → `lienSaleDecision` → `pledgedSaleAllowed` (`lender.ts:945-949`) refuses a pledge without a release. Both export names call the same `settlePowerExportTool`, which returns `SALE_REQUIRES_LIEN_RELEASE` with `{reason, enablingTool, quoteData, ignoredArgs, marker}` before any engine call (L117-123). Replay is non-destructive (`state` returned unchanged).
4. **Effective.** With a pledge recorded and no release, neither export name can post cash. Correct enabling tool from `lienSaleDecision` is `pay_off_lien` until a payoff marker exists, then `release_lien` (`lender.ts:867-869`), matching finance.md and land-water.md. `powerExportLienBlock` instead hardcodes `release_lien` (L93) — MEX-05.
5. **Observable and recoverable.** The refusal carries the reason, both quote figures and the marker; `get_power_status`, `get_credit_status` and the lot badge disclose pledge state. `release_lien` refuses `NOT_PLEDGED` or `PAYOFF_REQUIRED` with a specific enabling tool; `pay_off_lien` requires a live operating-line balance and sufficient cash (`finance-credit.ts:1042-1077`).
6. **Settled and durable.** On release, the marker is appended, collateral funds recomputed with `nextCreditSequence`, and a `LIEN_RELEASED` notice posted (`finance-credit.ts:929-990`). No ledger entry for the release itself. Scoring stays lien-agnostic (LC-16), so pledging does not double-count NAV.
7. **Repeatable and economical.** Guards are marker-driven and idempotent. The sequence of pledge → pay_off → release → export is source-supported. Economics not re-probed.

## Resolved items confirmed at this stage (do not re-report)

- **One authoritative lien guard on both export names:** both `sell_power_export` and `settle_power_export` invoke `settlePowerExportTool`, which calls `powerExportLienBlock` → the single `lienSaleGuard` imported at `diversification.ts:39`. No second, divergent guard on either name (source-verified).
- **One-time metered settlement guard:** `powerExportSettlementOnceKey` + ledger once-key (`power-system.ts:621-626, 673-692`) prevents double cash (source-verified).
- **M104-03:** pledge and release notices use `nextCreditSequence` (`finance-credit.ts:848, 929, 968-986`) — present (source-verified).

## Gaps at this stage

- **MEX-04 (High)** — `settle_energy_contracts` (`diversification.ts:267-295`) posts the on-farm contracted revenue to `cash`/`other_income` from `settleEnergyContracts` (`diversified-enterprises.ts:993-1013`) and credits the export meter (L1062-1065) with **no lien check** on any site id. A pledged energy site can therefore post sale cash and grow the export balance before `release_lien`, defeating the advertised guard. See `findings-and-fixes.md`.
- **MEX-03 (Low)** — `'power_export'` in the guarded id list cannot be pledged: `resolveCollateralValueCents` only resolves machinery, structures or warehoused lots. Only the site-id branch is live.
- **MEX-05 (Low)** — hardcoded `release_lien` skips the correct `pay_off_lien` first hop.
- **MEX-06 (Low)** — observations hardcode `settle_power_export` as enabling tool even while blocked.

**Evidence class for all source claims above: source-verified.** No runtime claim is made.
