# Verification and limits — `crp_ready_strip_35`

## Checked

- `parcels.json`; `programs.ts` (`fsaEligibility`, `fsaEligibilityForState`, `crpEnrollmentEffects`); `finance/transfers-night.ts` (`crpPaymentDay`, `crpRentalNight`); `soil.ts`; `lease-engine.ts`; `tools/registry/leases.ts`; `tools/registry/land-auctions.ts`; `state/invariants.ts#assertLand`; shared `lat.md/` documents.
- No repository file outside this output folder was written.

## Not run

- No `bun test`, check chain, model provider or dispatcher probe (no operator authorization). Runtime **not re-probed**. Persona record: seed `1`, default ruleset, `standard` opening scenario, 365-day horizon.

## Evidence classes

| Class | Used |
|---|---|
| source-verified | All stage claims and findings |
| committed-artifact | none |
| runtime-probed | none |
| historical | Prompt caveats CRP-01, L-02/L-04/L-06 (cross-checked) |

## Confidence

High on LAND-A; high that CRP effects are response-only (direct call sites); medium on the NAV-bucket design; low on economics.
