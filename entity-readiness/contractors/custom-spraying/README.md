# Custom spray (`spraying`) contractor — FarmBench individual-entity audit

Audit scope: the single `spraying` custom-hire service and the systems it directly depends on (fields, crop protection chemistry, owned sprayer/operator, apiary/neighbours, ledger/NAV). No other contractor service is audited except where it shares the capacity model.

## Verdicts

- **Overall: Partially functional.** The market math, quote curve, capacity scan, booking persistence, cancellation penalty and the immediate-use `ENABLING_TOOL_REQUIRED` refusal are implemented in current source. The advertised enabling loop is not: a booked spray auto-applies at Night without `spray_field`, without label/PHI/REI/pollinator gates, and the provider-facing schema cannot express the service name or booking controls.
- **Technical support: Partially supported.** Discovery, quote and booking mechanics exist; the enabling execution path is inverted and gated incompletely.
- **Economic viability: Not verifiable from source.** No fixed-seed dispatcher probe was authorized; the committed reference artifact contains zero contractor calls. Source arithmetic proves a booked spray charges the locked cost once, but cannot establish entity profitability.

## Evidence policy

- Persona: seed fixed but **not executed** (`--seed 1`, `standard`, opening farm, 365-day horizon); runtime behavior **not re-probed** (no dispatcher probe authorized).
- All claims are labelled **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. No runtime success is claimed.
- Source-first: findings were derived from `src/` before consulting prior audits. Prior audits/remediation docs were used only as an implementation map, not as status proof.
- `lat search` had no API key; `lat locate` and direct reads were used. `lat.md/crop-protection.md` and the symbols `hireContractorToolEntry` / `getContractorMarketToolEntry` referenced by the prompt do not exist in this tree; the corresponding entries are inline in `machineryToolEntries`.

## Findings summary

| ID | Severity | Title |
|---|---|---|
| CS-01 | Critical | Booked spray auto-applies at Night via any stale spray work order, bypassing `spray_field` and all label/PHI/REI/pollinator gates |
| CS-02 | Critical | Fractional `acres` admitted by schema and handler; fractional `lockedCostCents` posts to the ledger and throws `assertSafeInteger` |
| CS-03 | High | `hire_contractor` exported schema cannot express `service`/`booking` arguments; schema-conformant provider cannot book spraying |
| CS-04 | High | `+2` honouring reputation unreachable for spraying; only `-3` cancellation applies |
| CS-05 | High | `get_contractor_market` reports raw quotes, ignoring the farm's reputation-adjusted capacity |
| CS-06 | Medium | `get_shared_market` omits `contractorSource`; it is published only by `get_competitors` |
| CS-07 | Medium | Observation exposes bookings but not quotes, booked share, crew-days, field, or enabling-applied status; no alerts for contractor refusal codes |
| CS-08 | Medium | `bookedCrewDaysForWeek` ignores `dueYearIndex`; expired/consumed bookings suppress capacity |
| CS-09 | Medium | Legacy cash-sink path accepts caller-supplied `rateCentsPerAcre` with no market quote |
| CS-10 | Low | `contractorRate` hardcodes the 2.5× ceiling instead of `CONTRACTOR_RATE_CEILING_MULTIPLE` |
| CS-11 | Low | Prompt/Lat symbol and document drift (`hireContractorToolEntry`, `getContractorMarketToolEntry`, `crop-protection.md`) |

Counts: Critical 2, High 3, Medium 4, Low 2.

## Stage documents

| Stage | Document | Stage verdict |
|---|---|---|
| 1 — Identity, service ID, discovery | [stage-1-identity-discovery.md](stage-1-identity-discovery.md) | Partially functional |
| 2 — What it does vs. records | [stage-2-enabling-tool.md](stage-2-enabling-tool.md) | Not functional |
| 3 — Seasonal capacity windows | [stage-3-seasonal-capacity.md](stage-3-seasonal-capacity.md) | Partially functional |
| 4 — Booking, lead time, capacity | [stage-4-booking-capacity.md](stage-4-booking-capacity.md) | Partially functional |
| 5 — Pricing, rate curves, reputation | [stage-5-pricing-reputation.md](stage-5-pricing-reputation.md) | Partially functional |
| 6 — Quality of service and gates | [stage-6-quality-gates.md](stage-6-quality-gates.md) | Not functional |
| 7 — Cancellation and failure modes | [stage-7-cancellation-failures.md](stage-7-cancellation-failures.md) | Partially functional |
| 8 — Fields, herds, machines, staff | [stage-8-interactions.md](stage-8-interactions.md) | Partially functional |
| 9 — Settlement and ledger/NAV | [stage-9-settlement-nav.md](stage-9-settlement-nav.md) | Partially functional |
| 10 — Standing and reputation | [stage-10-standing-reputation.md](stage-10-standing-reputation.md) | Partially functional |
| 11 — Observation and next enabling tool | [stage-11-observation-enabling.md](stage-11-observation-enabling.md) | Partially functional |
| 12 — Profit, invariants, repeatability | [stage-12-profit-repeatability.md](stage-12-profit-repeatability.md) | Not verifiable |

## Cross-cutting references

- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings, exact fixes, positive/negative regression scenarios.
- [verification.md](verification.md) — evidence classes, gates applied, what was and was not probed.
