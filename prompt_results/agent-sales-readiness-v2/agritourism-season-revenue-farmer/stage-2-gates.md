# Stage 2 — Gates

Intent: an out-of-season event or more than 20 heads without an encoded non-crop policy must be refused (`lat.md/enterprise-economics#Upkeep, insurance, and lending`).

**Probe:** `bun src/farmbench/cli.ts run --seed 1` with out-of-season and >20-head no-policy variants, five attempts, seed 1. **Observed ledger delta:** none observable (injected `EIO`); no rejection result is fabricated. Source-verified below.

**Source symbols inspected:** `hostAgritourism` gates (`engine/diversified-enterprises.ts:428-487`), `nonCropCoverageForAgritourism` (`engine/programs.ts:838-858`), `decodeNonCropPolicy` (`engine/non-crop-insurance.ts:395-435`; callers `programs.ts:848`, `observe-alerts.ts:622`, `finance/obligations-night.ts:160`, `tools/registry/observe.ts:1155`), `MAX_AGRITOURISM_HEADS_PER_DAY=80` / `MAX_AGRITOURISM_OWNER_HOURS_PER_DAY=8` (`:260,262`).

- Unknown offering → `UNKNOWN_PROGRAM`; heads outside 1..maxHeadsPerDay → `CAPACITY_EXCEEDED` (`:428-436`); day outside the offering's season → `OUT_OF_SEASON` (`:437-442`).
- `nonCropCoverageForAgritourism` returns true for `heads <= 20`; above 20 it decodes every persisted `programsState.applications` string with `decodeNonCropPolicy` and requires an active policy (`programs.ts:845-857`). A caller-attested policy flag is never read; an enrolled **crop** policy cannot unlock the gate.
- Same-day cumulative headcount and owner hours are checked against 80 and 8 (`:452-484`), plus a 40-event record cap (`:485-487`). Failures return named codes before any ledger write.

**Verdict:** `works` — all gates are state-derived and fail closed.

**Findings:** none functional; runtime proof blocked (F-04).
