# Collateral → lien → rating → solvency seam audit (three-entity interaction)

- Prompt: `prompts/plan-prompt/seams-09-collateral-lien-rating-solvency.md`
- **Evidence frame (recorded, not executed):** seed `1`, `standard` ruleset, default opening scenario, 365-day horizon (4 phases/day). No fixed-seed dispatcher probe was authorized or run; runtime behavior was **not re-probed**. No `bun test`, no check chain, no live model provider.
- **Evidence labels:** all current statements below are **source-verified** (derived from current source/docs). Prior report text in this folder is **historical** only. No **runtime-probed** or **committed-artifact** claim is made.

## Overall verdict

**Partially functional.**

The single pledge authority does bind valuation, most sale outlets, the rating marker and the distress postings, but it does not bind *every* sale or the operating-line draw:

- **Pledge authority** is genuinely asset-derived and ignores caller values.
- **Lien guard** is a single shared decision, but three community outlets dispose of pledged lots without calling it.
- **Rating event** persists from real defaults and is remembered by later underwriting.
- **Borrowing base** sizes draws from pledge headroom, but a `D` rating does not reduce an operating-line draw and receives the same band terms as `A`/`B`.
- **Solvency** has one bankruptcy authority and balanced, once-per-year distress postings; no free cash was found at source.

### Separate results

- **Technical support:** partially functional — one High outlet-bypass defect (F-01) and two Medium credit-authority gaps (F-02, F-03). Stage 1 and Stage 3 pass; Stage 5 passes with one Low disclosure observation (F-04).
- **Economic result:** **not established**. This is a source-only audit; no fixed-seed run proves the seam's economics, and no profitability assumption (seed 1 or reference) is used.

## Stage index

| # | Stage | Verdict | Document |
|---|-------|---------|----------|
| 1 | Pledge authority (`pledgedCollateralValueCents`) | Pass | [stage-1-pledge-authority.md](stage-1-pledge-authority.md) |
| 2 | Sale gate (`lienSaleGuard`) | Partial (F-01) | [stage-2-sale-gate.md](stage-2-sale-gate.md) |
| 3 | Rating event (`applyCreditRatingEvent`) | Pass | [stage-3-rating-event.md](stage-3-rating-event.md) |
| 4 | Borrowing base (rating + pledge) | Partial (F-02, F-03) | [stage-4-borrowing-base.md](stage-4-borrowing-base.md) |
| 5 | Solvency (`applyOverdraftDistress` + NAV) | Pass / Low (F-04) | [stage-5-solvency.md](stage-5-solvency.md) |

Findings: [findings-and-fixes.md](findings-and-fixes.md) · Verification record: [verification.md](verification.md)

## Resolved since prior audit

Confirmed **resolved** in current source (do not re-report as open):

1. **Pledge value is asset-derived; caller collateral values are ignored.** `resolveCollateralValueCents` (`src/farmbench/engine/lender.ts#resolveCollateralValueCents`) resolves only a real machine, structure or lot; `pledge_collateral` echoes `collateralValueCents`/`collateral_value_cents` in `ignoredArgs` (`src/farmbench/tools/registry/finance-credit.ts:800-807`, `:830-856`) and `deriveCollateralFunds` strips every caller `collateral_value:` key and rebuilds from live assets (`lender.ts#deriveCollateralFunds`, `:779-789`).
2. **`lienSaleGuard` is the shared guard** and `lienSaleStatusForLot` the shared lot query (`lender.ts:844`, `:893`); spot, elevator/direct, contract, perennial, machinery, structure, fish, auction, logistics, energy-export and forced-sale-disposal outlets call it (see Stage 2 call-site matrix). Only the community outlets remain (F-01).
3. **`lenderStandingTermFactor` and `hasWarehouseReceipt` are the live standing / receipt authorities** (`credit.ts#lenderStandingTermFactor:902`, `lender.ts#hasWarehouseReceipt:169`), consumed on credit and sale paths (`finance.ts:458`, `finance/lending-night.ts:77`, `finance-credit.ts:813`).
4. **Distress fee postings are balanced; no cash mint at source level.** `applyOverdraftDistress` debits `fines` and credits `cash` for the same cents (`credit.ts:726-742`) and stamps one fee marker per crop year (`OVERDRAFT_DISTRESS_FEE_MARKER_PREFIX` + `yearIndex`, `:722`).
5. **Rating events are live from persisted defaults**, not memo-only: `applyCreditRatingEvent` is reached via `recordLoanDefaultConsequences` from term-loan service (`finance.ts:683`) and covenant default (`lender.ts:1229`); `applyOverdraftDistress` is called by the Night lending pass (`finance/lending-night.ts:167`).

**Still open on re-verification:** F-01 (broadened to three outlets), F-02, F-03, plus the Low F-04 disclosure observation.
