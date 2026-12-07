# Stage 7 — Profit

Does a fixed-seed 365-day year reward real stewardship and punish paper-only enrollment, or are credits cosmetic?

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Yes | credits, cash, NAV visible |
| Reachable | Yes | enroll → verify → settle |
| Executed | Not re-probed | no dispatcher probe authorized |
| Effective | Yes | credits pay and enter NAV |
| Observable | Yes | status + NAV readouts |
| Settled | Yes | payment posted |
| Repeatable | Yes | once per field-year |

## Trace

- Verified credits settle to cash (`src/farmbench/tools/registry/advanced-systems.ts:1821`; Night `src/farmbench/engine/financial-lifecycle.ts:257`) and enter NAV (`src/farmbench/engine/scoring.ts:155`).
- Source symbols: `src/farmbench/engine/ecosystem-markets.ts:761`, `:772`; `src/farmbench/engine/scoring.ts:155`.
- Evidence class: source-verified for mechanism; not re-probed for the year delta.

## Result

Credits are not cosmetic: they post cash and NAV. The reward asymmetry between real stewardship and paper enrollment is weaker than the lens wants, because verification pays a traceability proxy (stage 4) and a one-year term can settle without permanence exposure (stage 5). The fixed-seed year delta was not probed.
