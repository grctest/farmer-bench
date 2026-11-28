# Stage 4: Live damage path

## Auditor stance

Seed `farmbench-audit-049-crow`, ruleset `standard`, planted host field, 365 days. **Stage verdict: Functional.** Evidence: source-verified. Runtime not re-probed.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Seam-absent identity | `wildlifeFieldFactor` (`wildlife.ts:435-437`) | source-verified | exactly 1 without seam or unplanted |
| Seam-present damage | `wildlife.ts:438-461` | source-verified | pressure × 0.025 × remaining, capped 0.18, 3 dp |
| Suppression | `wildlifeDamageRemainingForSpecies` (`:357-376`) | source-verified | best single active efficacy |
| Vulnerability | `wildlifeVulnerableOnDay` (`:412-424`) | source-verified | planted stand + days 40–260 |
| Agronomy feed | `agronomy.ts:126,571,590,1141,1171,1516` | source-verified | trailing factor into `fieldPestQuality` → persisted `pestQuality` |
| Observation privacy | `wildlifeObservation` (`:227-259`) | source-verified | noisy values only |

## Complete trace

| Gate | Evidence |
|---|---|
| Exposed | Engine helper with live caller `agronomy.ts:1171`; not a tool. |
| Reachable | Seam from `recordWildlifeObservation` (`:668-707`) or `installWildlifeControl` (`:632-639`). |
| Executed | `wildlifeFieldFactor` called inside `fieldPestQuality`, validated 0..1 (`:578-580`) and multiplied (`:590`). |
| Effective | `pestQuality: pestQ` persisted in `advanceFieldCrop` (`:1516`). |
| Observable/recoverable | Quality via crop/harvest reads; stale sighting does not restore damage (`:426-429`). |
| Settled/durable | Recomputed from persisted seam + clock; no runtime probe. |
| Repeatable/economical | Deterministic; unscouted fields bit-identical (factor 1). |

## Stage-specific trace

Crow at day 200 with pressure `p ≥ 0.194` and no control: `damage = p × 0.025 × 1`, capped at 0.18. With `bird_netting` (0.70 − 0.0005/day), remaining ≈ 0.30 at day 0. `controlEfficacy` (`:262-281`) forces 0 past 120 days. A crow sighting at day 270 is stale for status but hidden pressure still drives damage while the planted window (≤260) is open.

## Stage findings and fixes

No engine defect here; cap/threshold findings WLD-crow-01/03. See `findings-and-fixes.md`.

## Positive / negative regression scenarios

- Positive: scouted planted sunflower field at day 200, pressure 0.60 → factor `1 − min(0.18,0.015) = 0.985`, persisted quality reduced.
- Negative: unscouted or fallow field → factor exactly 1.
- Probe status: **not run**.
