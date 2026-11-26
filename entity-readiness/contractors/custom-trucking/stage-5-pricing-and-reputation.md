# Stage 5 — Pricing, rate curves and reputation

**Claim scope.** Verify 900 × (1 + 1.5 × bookedShare²) capped at 2.5× (2250¢/acre), quote `ceil(rateCents/10)` per acre with offered rate ≥ quote, reputation factor 0.8 + score/250 applied to capacity only, standing read from persisted state, and no cash minting from overpay. All **source-verified**; runtime not re-probed.

## Evidence matrix

| Claim | Source symbols (file:line) | Evidence class | Result |
|---|---|---|---|
| Rate curve and 2.5× cap | `commercial-helpers.ts#contractorRate:8–18` (`booked = 1 - remaining/100` at `:15`, `rate = base*(1+1.5*booked**2)` at `:16`, `Math.min(base*2.5, Math.round(rate))` at `:17`) | source-verified | pass (hardcoded 2.5 — CT-15) |
| `trucking` base 900, ceiling 2250 | `contractor-capacity.ts#BASE_RATE_CENTS:26–36` (`:32`), `#CONTRACTOR_RATE_CEILING_MULTIPLE:68`; `contractorBaseRateCents:75–81` | source-verified | pass |
| Quote floor `ceil(rateCents/10)` and offered ≥ quote | `machinery.ts:1111–1129` (future), `:1212` (immediate uses derived rate); `contractor-capacity.ts#contractorQuotedRateCents:153–158` | source-verified | pass mechanically, **fail economically (CT-03)** |
| Caller can supply a higher rate (overpay) | `machinery.ts:1112–1130` — `rateRaw` accepted when ≥ `quotedRatePerAcre`; `lockedCostCents = ratePerAcre * acres` | source-verified | **fail (CT-03/CT-02)** — spends more own cash, does not mint |
| Reputation factor 0.8 + score/250 on capacity only | `contractor-capacity.ts#reputationAdjustedContractorCapacityPct:385–400` (`factor = 0.8 + score/250` at `:395`, clamped `[0,100]` at `:396–399`); applied via `#contractorAdjustedRemainingPct:327–340` | source-verified | pass (0→0.8, 50→1.0, 100→1.2) |
| Standing read from persisted state | `machinery.ts#contractorContext:121–130` calls `getCounterpartyReputation(state,'contractor').score` (`:128`); `reputation.ts#getCounterpartyReputation:84–92` | source-verified | pass |
| Overpay cannot buy capacity | `bookContractor` ignores `offeredRateCents` (`contractor-capacity.ts:265–318`); capacity uses `contractorAdjustedRemainingPct` only (`:279`, `:327–340`) | source-verified | pass |
| No cash minted | All posted amounts are `ratePerAcre*acres` debited to expense and credited from cash (`machinery.ts:1317–1329`, `coop-system.ts:480–492`); standing deltas do not post cash (`reputation.ts:119–151`) | source-verified | pass |

## Full trace

- **Public tool/action + exact schema.** `get_contractor_market` publishes `quotedRateCents` from raw quotes (`machinery.ts:857–869`); `get_machinery_status` publishes adjusted quotes (`machinery.ts:206–232`); `hire_contractor` accepts `rateCentsPerAcre`/`rate` via the closed schema (`input-schema-fallbacks.json#hire_contractor`).
- **Registration/availability predicate.** As stage 1; no duplicate rate authority is registered.
- **Handler.** `hire_contractor` future path calculates `quotedRatePerAcre = Math.ceil(future.booking.rateCents / 10)` (`:1111`), validates the offer (`:1115–1129`), locks cost (`:1130`); immediate path uses `Math.ceil(booking.booking.rateCents / 10)` (`:1212`) and checks cash (`:1214–1223`).
- **Engine mutation.** `bookContractor` returns `rateCents` from `contractorQuotedRateCents(base, remaining)` (`contractor-capacity.ts:284–287`, `:153–158`), which delegates to `contractorRate` (`commercial-helpers.ts:8–18`). The handler does not mutate reputation based on price; `adjustReputation` is called with a fixed `+2` on immediate honour (`machinery.ts:1391–1406`) and `−3` on cancel (`:1476–1492`).
- **Scheduler/Night caller.** Night settlement posts the locked cost unchanged (`coop-system.ts:419`, `:480–492`); it does not reprice.
- **Persisted state + invariants.** `amountCents = lockedCostCents` (`machinery.ts:1154`); integer assumption violated by fractional acres (CT-01). Reputation persisted as bounded integer 0..100 (`reputation.ts:38–40`, `invariants-community.ts:59–89`).
- **Observation/alert.** `contractorScore` published by `get_contractor_market` (`machinery.ts:877`) and in observation's reputation view (`observe-views.ts:2360–2369`); `cancellationPct` published (`:879`). The published quote unit is undocumented (CT-03).
- **Ledger/NAV settlement.** One expense posting as above. No receivable is created by a hire. The `ContractorBooking.cancellationPenaltyCents` field is a unit-mismatched dead field (CT-16).
- **Evidence class:** source-verified; runtime not re-probed.

## Gates

- **Exposed:** pass.
- **Reachable:** pass — quotes visible before commit, cash checked.
- **Executed:** pass — all pricing helpers have live callers.
- **Effective:** **fail for the economic contract** — the default quote is 1/10 of the published curve and the caller may override upward (CT-03); the rate ceiling constant is not the authority (CT-15).
- **Observable+recoverable:** partial — quote values are shown, units are not (CT-03); the dead penalty field can mislead (CT-16).
- **Settled+durable:** pass — locked cost is what settles.
- **Repeatable+economical:** not verifiable; source arithmetic is deterministic but no seed-level profitability claim is made.

Findings: CT-01, CT-03, CT-15, CT-16.
