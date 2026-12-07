# Stage 6 — NAV

Do credits enter NAV or remain off the balance sheet? `ecosystemNavCents`.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Yes | `get_nav_breakdown` |
| Reachable | Yes | scoring breakdown |
| Executed | Yes | `ecosystemCreditsNavCents` in scoring |
| Effective | Yes | verified records only, net of fee |
| Observable | Yes | `ecosystemCredits` field |
| Settled | Yes | counted in NAV |
| Repeatable | Yes | pure derivation |

## Trace

- `ecosystemNavCents` = payment − registry fee for verified records (`src/farmbench/engine/ecosystem-markets.ts:772`).
- `ecosystemCreditsNavCents` sums un-settled verified records (`:581`), used by scoring (`src/farmbench/engine/scoring.ts:155`).
- Bucket weight: 0.5 and 1.0 in the optional bucket map (`src/farmbench/engine/scoring.ts:815`, `:843`).
- Source symbols: `src/farmbench/engine/ecosystem-markets.ts:581`, `:772`; `src/farmbench/engine/scoring.ts:155`.
- Evidence class: source-verified.

## Notes

Credits do enter NAV, but only verified records, net of the registry fee, and only until settled. The bucket weighting means NAV does not treat them at full face value by default.
