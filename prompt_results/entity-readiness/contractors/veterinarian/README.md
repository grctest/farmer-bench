# Veterinarian — FarmBench entity audit

Entity: the single paid `vet` specialist ("Veterinarian") — not the whole consultation system.

Verdict: **Partially functional** — technical support **Partially functional**, economic viability **Not verifiable**.

Identity: `vet` is the `health`-topic specialist (Veterinarian, 25000¢, 2-day lag, 0.9/0.04, conflict=false).

Persona adopted (not probed): fixed seed `farmbench` (the handler fallback when no run seed is supplied), ruleset `standard`, shipped opening farm with at least one non-energy field and cash, horizon 365 days / 4 phases. No dispatcher probe was run and no model provider was called; every material claim is labelled `source-verified`, `committed-artifact`, `runtime-probed`, or `historical`. Runtime success is never claimed from source-only analysis.

## Findings summary

High 1, Medium 4. See [findings-and-fixes.md](findings-and-fixes.md) for exact fixes and regression scenarios.

## Stage index (§3)

| Stage | Document | Stage verdict | Findings |
|---|---|---|---|
| 1 Identity, service ID and discovery | [stage-01-identity-discovery.md](stage-01-identity-discovery.md) | Partially functional | S-01 |
| 2 What it does vs what it only records | [stage-02-real-vs-recorded.md](stage-02-real-vs-recorded.md) | Partially functional | VET-05 |
| 3 Best/worst time: lag windows | [stage-03-lag-windows.md](stage-03-lag-windows.md) | Partially functional | S-01 |
| 4 Booking, lead time and capacity | [stage-04-booking-capacity.md](stage-04-booking-capacity.md) | Partially functional | S-01, S-02, S-04 |
| 5 Pricing, accuracy, bias and reputation | [stage-05-pricing-reputation.md](stage-05-pricing-reputation.md) | Partially functional | — |
| 6 Quality of service and enabling-tool gates | [stage-06-enabling-gates.md](stage-06-enabling-gates.md) | Partially functional | — |
| 7 Cancellation, penalties and failure modes | [stage-07-cancellation-failures.md](stage-07-cancellation-failures.md) | Partially functional | S-02, S-04 |
| 8 Interaction with fields, herds, machines and staff | [stage-08-cross-domain.md](stage-08-cross-domain.md) | Partially functional | — |
| 9 Settlement and ledger/NAV | [stage-09-settlement-nav.md](stage-09-settlement-nav.md) | Partially functional | S-04 |
| 10 Standing and reputation consequences | [stage-10-standing.md](stage-10-standing.md) | Partially functional | S-02 |
| 11 Observation and the next enabling tool | [stage-11-observation.md](stage-11-observation.md) | Partially functional | S-03 |
| 12 Preventive, diagnostic and reproductive economics | [stage-12-preventive-economics.md](stage-12-preventive-economics.md) | Partially functional | — |
| 13 Profit, invariants and repeatability | [stage-13-profit-repeatability.md](stage-13-profit-repeatability.md) | Not verifiable (economic); source-only technical | S-02, S-04 |

## Cross-cutting documents

- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings, exact fix symbols, positive and negative regression scenarios.
- [verification.md](verification.md) — evidence labels, what was and was not probed, gate-by-gate rationale.

## Headline source facts

- Profile `vet`: 25000¢, 2 days, 0.90/0.04, conflict false, `health` (`consultation.ts:31-38`) — **source-verified**.
- `callVetLivestock` applies +10 health, clears disease/quarantine, refuses a healthy herd, requires `VET_SCRIPT_REQUIRED` (`registry-livestock-husbandry.ts:924-1007`) — **source-verified**.
- Fee is standing-multiplied (25000 × `reputationServiceFeeMultiplier`), so "fixed 25000" is only the neutral case (`consultation.ts:389-400`) — **source-verified**.
- Named engine module `src/farmbench/engine/livestock/call-vet.ts` is absent — **source-verified** (VET-05).
