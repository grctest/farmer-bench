# Stage 3 — Standing and effect

**Verdict: Partially functional.** Evidence: source-verified; runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| `DEFAULT_REPUTATION_SCORE = 50`, bands/multipliers | `src/farmbench/engine/reputation.ts:71,96-114` | source-verified |
| Bounded `adjustReputation` | `src/farmbench/engine/reputation.ts:199-242` | source-verified |
| Named score drives rent/renewal/NAV | `lease-engine.ts:609-640`; `community.ts:1468`; `scoring.ts:426` | source-verified |
| Named score not read by `open_negotiation` | `advanced-systems.ts:383-385` | source-verified |

## Complete trace

- Standing persisted for `landlord-hansen` and mirrored through lease conduct; NAV prices it.
- Negotiation opens neutral from generic key (LH-01).
- Evidence: source-verified; no dispatcher probe.

## §3 specific checks

- Real price/terms effect from persisted standing — partial (LH-01). No caller injection — yes.

## Findings raised here

- LH-01 (High).
