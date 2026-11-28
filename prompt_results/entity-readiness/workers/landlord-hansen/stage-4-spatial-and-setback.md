# Stage 4 — Spatial and setback interaction

**Verdict: Partially functional.** Evidence: source-verified; runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| `landlordReputationKey` resolves lease → named id | `src/farmbench/engine/reputation.ts:167-180` | source-verified |
| Lease binds parcel/field | `src/farmbench/engine/lease-engine.ts:159-229` | source-verified |
| Conservation restriction on lease | `src/farmbench/engine/lease-engine.ts:40-47,159-201` | source-verified |
| Clawback trigger from cropStand, not code | `src/farmbench/engine/finance/transfers-night.ts:317-323` | source-verified |

## Complete trace

- `landlordReputationKey` resolves the named lessor for lease-facing seams (unlike the generic negotiation root — LH-01); discretionary flags on neighbours are unrelated to the lessor entity.
- Conservation set-aside on the named lease is enforced only through the coarse Night trigger/cash-capped clawback (LH-02).
- Evidence: source-verified; no dispatcher probe.

## §3 specific checks

- Named key resolves for lease — yes. Lease notice/setback consequence — LH-02.

## Findings raised here

- LH-02 (Medium), NB-02 (Low).
