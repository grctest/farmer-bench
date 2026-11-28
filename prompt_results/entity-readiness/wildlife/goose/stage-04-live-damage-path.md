# Stage 4: Live damage path

## Auditor stance

Seed `farmbench-audit-049-goose`, ruleset `standard`, planted host field, 365 days. **Stage verdict: Functional.** Evidence: source-verified. Runtime not re-probed.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Seam-absent identity | `wildlifeFieldFactor` (`wildlife.ts:435-437`) | source-verified | returns exactly 1 when no seam or unplanted |
| Seam-present damage | `wildlife.ts:438-461` | source-verified | pressure × 0.03 × remaining, summed, capped 0.18, 3 dp |
| Suppression | `wildlifeDamageRemainingForSpecies` (`:357-376`) | source-verified | best single active efficacy; no stacking |
| Vulnerability | `wildlifeVulnerableOnDay` (`:412-424`) | source-verified | planted stand + days 0–150 |
| Agronomy feed | `agronomy.ts:126,571,590,1141,1171,1516` | source-verified | trailing factor into `fieldPestQuality`, persisted as `pestQuality` |
| Observation privacy | `wildlifeObservation` (`:227-259`) | source-verified | noisy values only; hidden draw never published |

## Complete trace

| Gate | Evidence |
|---|---|
| Exposed | Engine helper with a live caller at `agronomy.ts:1171`; not a tool itself. |
| Reachable | Seam created by `recordWildlifeObservation` (`:668-707`) or `installWildlifeControl` (`:632-639`). |
| Executed | `wildlifeFieldFactor` is called inside `fieldPestQuality`, validated `0..1` (`agronomy.ts:578-580`) and multiplied (`:590`). |
| Effective | `pestQuality: pestQ` persists in `advanceFieldCrop` (`:1516`) — damage reaches crop quality, not just scouting. |
| Observable/recoverable | Quality appears in crop/harvest reads; stale sighting does not restore damage (`:426-429`). |
| Settled/durable | Recomputed from persisted seam + clock; no runtime tick probe. |
| Repeatable/economical | Deterministic; unscouted fields stay bit-identical (factor 1). |

## Stage-specific trace

Goose at day 120 with pressure `p ≥ 0.079` and no control: `damage = p × 0.03 × 1`, capped at 0.18. With `bird_netting` (efficacy 0.70 − 0.0005/day), remaining ≈ 0.30 on day 0; with `repellent`, remaining ≈ 0.62 decaying 0.009/day. `controlEfficacy` (`:262-281`) forces 0 past `persistenceDays`. A goose observation at day 160 is stale for status but hidden pressure still drives damage while the planted window (≤150) is open through day 150.

## Stage findings and fixes

No engine defect here; cap/threshold findings are WLD-goose-01/03. See `findings-and-fixes.md`.

## Positive / negative regression scenarios

- Positive: scouted planted wheat field at day 120, pressure 0.60 → factor `1 − min(0.18, 0.018) = 0.982`, persisted quality reduced.
- Negative: unscouted or fallow field → factor exactly 1.
- Probe status: **not run**.
