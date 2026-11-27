# Custom grain-hauling contractor (`hauling`) — individual-entity audit

Standalone FarmBench audit of the single hireable service `hauling`, executed from `/workspace/farmer-bench/plan-prompt/contractors-03-custom-hauling.md`. Source-only: no dispatcher probes, no `bun test`, no live provider, no full check chain. No source, test, catalog, config or `lat.md/` files were modified.

## Verdicts

| Scope | Verdict |
| --- | --- |
| Overall | **Partially functional** |
| Technical support | **Partially supported** — registered, reachable, capacity-priced, cancellable and Night-settled; but one caller-reachable harness fault, a mispriced default quote, a missing +2 honouring leg and several observation/NAV gaps |
| Economic viability | **Not verifiable at runtime; source indicates material mispricing** — default quote is 10× below `BASE_RATE_CENTS`, so a fixed-seed profitability claim cannot be made from this audit |

## Evidence posture

- Adopted persona seed (recorded for reproduction only, **not executed**): `hauling-audit-fixed-seed-20261125`; ruleset `standard`; opening scenario `createRun` default one-year farm; horizon 365 days.
- Every material claim below is labelled **source-verified** (current `src/`), **committed-artifact** (current `lat.md/`, `README.md`, `CHANGELOG.md`), **runtime-probed**, or **historical**. There are **no runtime-probed** claims in this audit: dispatcher probes were not authorized.
- Prior audits/status files were used only for context/ID collision checks; current status was derived from `src/` first.

## Stage documents

| Stage | File | Gate result |
| --- | --- | --- |
| 1 Identity, service ID, discovery | `stage-1-identity-and-discovery.md` | Partial |
| 2 Recorded-only vs field effect | `stage-2-recorded-only-behavior.md` | Partial |
| 3 Seasonal capacity windows | `stage-3-seasonal-capacity-windows.md` | Partial |
| 4 Booking, lead time, capacity | `stage-4-booking-and-capacity.md` | Partial (Critical defect) |
| 5 Pricing, rate curve, reputation | `stage-5-pricing-and-reputation.md` | Partial (High defect) |
| 6 Service-quality and enabling gates | `stage-6-enabling-gates.md` | Partial |
| 7 Cancellation and failure modes | `stage-7-cancellation-and-failures.md` | Mostly functional |
| 8 Field/herd/machine/staff interaction | `stage-8-cross-entity-interaction.md` | Partial |
| 9 Settlement, ledger, NAV | `stage-9-settlement-and-nav.md` | Partial |
| 10 Standing and reputation | `stage-10-standing-and-reputation.md` | Partial |
| 11 Observation and next enabling tool | `stage-11-observation-and-enabling-tool.md` | Partial |
| 12 Profit, invariants, repeatability | `stage-12-profit-invariants-repeatability.md` | Partial |

## Findings index

See `findings-and-fixes.md`. Counts: **1 Critical, 3 High, 4 Medium, 5 Low** (13 total).

| ID | Severity | One-line finding |
| --- | --- | --- |
| CH-01 | Critical | Fractional `acres` persists fractional locked cost → Night ledger posting throws (harness fault) |
| CH-02 | High | Published quote is in dimes; default locked cost is 10× below the 700–1750¢/acre curve |
| CH-03 | High | +2 honouring applied on immediate hire but not on booked-window Night settlement |
| CH-04 | High | Recorded-only booking is never disclosed as such; no delivery-path enabling hint |
| CH-05 | Medium | `get_contractor_market` ignores reputation/own bookings in quotes and `nextWeekWithCapacity` |
| CH-06 | Medium | `get_shared_market` has no `contractorSource` or per-service crew-day capacity |
| CH-07 | Medium | Pending booked liability omitted from NAV (`state.scheduled` not in obligations) |
| CH-08 | Medium | Phase gating is provider-list-only, not enforced at dispatch |
| CH-09 | Low | `CONTRACTOR_RATE_CEILING_MULTIPLE` defined but `contractorRate` hardcodes 2.5 |
| CH-10 | Low | `cancel_contractor_booking` handler alias `booking_id` absent from closed provider schema |
| CH-11 | Low | `ContractorBooking.cancellationPenaltyCents` is a unit-mismatched dead field |
| CH-12 | Low | `axleLimitLb` imported but never called (delivery-path gate unwired) |
| CH-13 | Low | Recorded-only nature not persisted on the booking record; inferred from `productId` |

## Verification summary

See `verification.md` for the gate-by-gate matrix, labels, boundaries and the explicit list of unverified runtime claims.
