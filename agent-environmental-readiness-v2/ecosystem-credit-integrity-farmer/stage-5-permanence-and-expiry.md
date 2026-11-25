# Stage 5 — Permanence and expiry (ecosystem-credit-integrity farmer)

## Design intent

`lat.md/marketing-channels.md#Ecosystem markets` requires credits to be clawed back on permanence breach/reversal and expired at contract end, with live callers in the season loop so an uncalled helper is not paper-only.

## Exposed / reachable / functional — wired and working

- `ecosystemPermanenceClawback` (`src/farmbench/engine/ecosystem-markets.ts#ecosystemPermanenceClawback:574-613`) returns a 2× payment clawback for early exit (`yearsHeld < permanenceYears`, `:583-596`) or a `reversalPct`-scaled clawback (`:597-612`). It has **live callers**: `cancelEcosystemEnrollmentRecord` (`:406-425`, via `cancel_ecosystem_enrollment` at `tools/registry/programs.ts:817`, clawback posted at `:849-904` to `fines`/`cash` with a processor-reputation hit at `:895-904`) and `ecosystemPendingClawbackCents` (`:625-637`, read by `get_ecosystem_markets` at `tools/registry/advanced-systems.ts:201`).
- `expireEcosystemRecords` (`:442-463`) is called by `expireEcosystemRecordsForState` (`:471-548`), which is invoked every night by `sweepComplianceFilings` (`src/farmbench/engine/compliance.ts:250-253`). On expiry of a previously verified record it posts `settlementQuoteCents` to `cash`/`other_income`, stamps `note:'credits settled'`, and emits `ECOSYSTEM_CREDITS_SETTLED`/`ECOSYSTEM_RECORD_EXPIRED` notices (`:495-546`). The 1-year season program makes this reachable in 365 days.
- `settle_ecosystem_credits` (`advanced-systems.ts:1472-1549`) provides the explicit settlement path with double-settlement guards (`:1486-1491`).

## Broken / missing for an AI agent

- `reversalPct` in `cancel_ecosystem_enrollment` is caller-supplied (`tools/registry/programs.ts:853`); there is no automatic reversal detection from field state (e.g. a ploughed cover crop) feeding the clawback. In a 1-year run the permanence-year branch dominates anyway (`yearsHeld = 0 < permanenceYears`), so early cancellation always triggers the 2× clawback — correct but not state-driven.
- `honour_land_enterprise_duty` exists (`tools/registry/land-enterprises.ts:81-100`, schema present) for the adjacent land-enterprise clawback; ecosystem credits have no analogous "maintain practice" acknowledgement, so permanence is only tested by cancellation.

## How to fix

Derive `reversalPct` from state (e.g. field tillage/enterpriseUse reversal after verification) rather than the caller; add a `maintain_ecosystem_practice` action that records continuity evidence and a state-driven reversal detector in the Night pass; keep the explicit cancellation tool for voluntary exits.
