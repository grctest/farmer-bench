# Stage 8 - Evidence and settlement

Does a fixed-seed 365-day year produce observable evidence that freshness is distinguishable, or is the mechanic cosmetic?

## Evidence matrix

| Check | Result | Source | Evidence class |
| --- | --- | --- | --- |
| Freshness is agent-visible | Pass | `get_imagery_status` returns `expiresAt`, `daysToExpiry`, `fresh` (`registry/imagery.ts:88-98`) | source-verified |
| Freshness gates a real action | Pass | prescription refuses stale (`imagery.ts:273-283`) | source-verified |
| Alerts enter observation | Pass | `observe-views.ts:3406` | source-verified |
| Deterministic RNG stream | Pass | dedicated `imagery` stream (`core/rng.ts:73`) | source-verified |
| 365-day probe evidence | Not captured | runtime not re-probed | historical |

## Trace

- The mechanic is **not cosmetic**: freshness changes whether a prescription succeeds and writes real irrigation factors, and the status read exposes the dated expiry and derived advice.
- With the fixed setup (seed 42, standard diversified farm, 365 days), the source path guarantees many opportunities for the warning band to fire (7-14 day revisit windows across a year), but the actual dispatcher transcript has not been re-probed in this audit.
- The economic question (does freshness-aware imagery pay?) is not settled here; the technical question is: freshness is distinguishable and load-bearing, subject to the refresh dead-end in F-09-01.
