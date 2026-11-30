# Equipment dealer — agentic readiness (re-run 3)

Overall verdict: **Partially functional**. Technical support: **Partially functional**. Economic viability: **Not verifiable**.

Source-first re-audit of the single `equipment_dealer` advice-and-sales counterparty against the current `src/` tree and `lat.md/`. Every claimed gap was re-derived; findings that no longer reproduce are moved to "Now-fixed / resolved" in `findings-and-fixes.md`. No fixed-seed dispatcher probe was run and no runtime success is claimed.

## Verdict basis

| Dimension | Result | Basis |
|---|---|---|
| Technical support | Partially functional | Dealer profile, advice, recommendation→`buy_machine` consumption, lead-time queue, repair/auction fees and financing are live; but the single quote authority is unwired, the advertised 800 bps/365-day loan is absent, and the seller conflict is a hard branch. |
| Economic viability | Not verifiable | Prices/fees/interest are state-derived, but no fixed-seed season A/B was run. |

## Findings snapshot

| ID | Severity | Status | Summary |
|---|---|---|---|
| M-1 | Medium | Open (stages 2, 6) | `equipmentDealerQuote` now exists but has no live caller — an unwired quote authority. |
| M-2 | Medium | Open (stage 6) | Advertised 800 bps / 365-day loan does not exist; `dealer_financing` is 1,050–1,400 bps / 1,095 days. |
| M-3 | Medium | Open (stage 7) | Seller conflict is a hard new/used branch, not a graded bias draw. |
| H-1 (module) | High | Now-fixed | `engine/quote.ts#equipmentDealerQuote` now exists. |

See `findings-and-fixes.md` for evidence, exact fixes and regressions; `verification.md` for the probe record.

## Stage index

1. `stage-1-identity-service-id-discovery.md`
2. `stage-2-effective-action-vs-record.md`
3. `stage-3-best-time-to-engage.md`
4. `stage-4-worst-time-and-lead-time.md`
5. `stage-5-booking-lead-time-capacity.md`
6. `stage-6-pricing-and-reputation.md`
7. `stage-7-service-quality-and-gates.md`
8. `stage-8-cancellation-and-failures.md`
9. `stage-9-interaction-with-farm-systems.md`
10. `stage-10-settlement-ledger-nav.md`
11. `stage-11-standing-and-reputation.md`
12. `stage-12-profit-and-repeatability.md`
13. `stage-13-invariants-and-365-day-durability.md`
