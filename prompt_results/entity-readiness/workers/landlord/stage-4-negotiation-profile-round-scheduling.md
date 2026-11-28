# Stage 4 — Negotiation profile and scheduling of rounds

**Verdict: Partially functional.** Evidence: source-verified; runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| `neg-landlord-standard`: 5 rounds, 1%/1%, 35%, 8%, 14d | `src/farmbench/catalog/data/negotiation/profiles.json:35-47` | source-verified |
| Profile lookup by id/kind | `src/farmbench/tools/registry/advanced-systems.ts:316-325` | source-verified |
| Seeded session with expiry/rounds/reservation | `src/farmbench/engine/negotiation.ts:280-336` | source-verified |
| Relationship factor bounded 0.5..1.5 | `src/farmbench/engine/negotiation.ts:149-178` | source-verified |
| Expiry closes session; no reopen | `src/farmbench/engine/negotiation.ts:380-385,494-514`; `advanced-systems.ts:441-527` | source-verified |

## Complete trace

- `open_negotiation` resolves profile, builds session via `createNegotiationSession` persisting `expiresYearIndex/expiresDay`, `maxRounds`, hidden `reservationPriceCents`, `relationshipFactor`.
- `make_negotiation_offer` → `submitNegotiationOffer` drives rounds, counters, accept/refuse/expire; caller fair price ignored (`:469-483,511-515`).
- Night: `financial-lifecycle.ts:211` calls `expireNegotiationSessions`.
- Observation: `get_negotiation_status` publishes expiry/rounds/score/factor (`advanced-systems-negotiation.ts:8-43`).
- Recovery: fresh session only — LD-04.
- Evidence: source-verified; no dispatcher probe.

## §3 specific checks

- Exact profile numbers match prompt — yes.
- Each round handler-driven — yes. Expiry observable — yes. Missed deadline recoverable via public tool — no (LD-04).
- Relationship weight shifts counter-quotes via `negotiationRelationshipFactor`.

## Findings raised here

- LD-01 (High), LD-04 (Medium).
