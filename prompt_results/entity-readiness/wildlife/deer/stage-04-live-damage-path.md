# Stage 4: Live damage path

## Auditor stance

Seed `farmbench-audit-049-deer`, ruleset `standard`, planted host field, 365-day horizon. **Stage verdict: Functional.** Evidence: source-verified. Runtime not re-probed.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Seam-absent identity | `wildlifeFieldFactor` (`wildlife.ts:435-437`) | source-verified | returns exactly 1 when `field.wildlife === undefined` or unplanted |
| Seam-present damage | `wildlife.ts:438-461` | source-verified | per-species pressure × 0.045 × remaining efficacy, summed, capped at 0.18, rounded to 3 dp |
| Control suppression | `wildlifeDamageRemainingForSpecies` (`wildlife.ts:357-376`) | source-verified | `min(1 − efficacy)` over active targeting controls; never stacks below best efficacy |
| Vulnerability gate | `wildlifeVulnerableOnDay` (`wildlife.ts:412-424`) | source-verified | run-day window + planted stand |
| Agronomy feed | `agronomy.ts:126,571,590,1141,1171,1516` | source-verified | optional trailing factor into `fieldPestQuality`, persisted as `pestQuality` |
| Observation privacy | `wildlifeObservation` (`wildlife.ts:227-259`) | source-verified | noisy clamped values; hidden draw never published |

## Complete trace

| Gate | Evidence |
|---|---|
| Exposed | `wildlifeFieldFactor` is an engine helper with a live caller in `agronomy.ts:1171`; not itself a tool. |
| Reachable | The seam is created by a real tool call: `recordWildlifeObservation` (`wildlife.ts:668-707`) or `installWildlifeControl` (`:632-639`). |
| Executed | Agronomy settlement calls `wildlifeFieldFactor(field, completedClock, seed)` (`agronomy.ts:1171`) inside `fieldPestQuality`, which validates `0 ≤ wildlifeFactor ≤ 1` (`:578-580`) and multiplies quality (`:590`). |
| Effective | `pestQuality: pestQ` is written into `advanceFieldCrop` (`agronomy.ts:1516`), so damage reaches persisted crop quality — not merely a scouting note. |
| Observable/recoverable | Quality effects appear through crop/harvest reads; observations stay noisy and stale observations do not restore damage (hidden pressure remains authoritative, `wildlife.ts:426-429`). |
| Settled/durable | Damage is recomputed from persisted seam + clock at settlement; no duplicated damage field. Runtime tick survival not probed. |
| Repeatable/economical | Deterministic given seed/state; an unprotected planted host field at peak can take damage; unscouted fields stay bit-identical (factor 1). |

## Stage-specific trace

For deer at a peak-season day with pressure `p ≥ 0.053` and no control: `damage = p × 0.045 × 1`, capped at 0.18. With an active `deer_fence` (efficacy 0.78, no habituation), `remaining = 0.22`, so `damage = p × 0.045 × 0.22`. With `repellent`, remaining rises as `0.62 − elapsed × 0.009` rounded to 3 dp (`controlEfficacy`, `wildlife.ts:262-281`), and reaches 0 after persistence expiry (30 days). A stale sighting (`>30` days) does not zero the damage: `freshWildlifeObservation` only governs *agent-facing* pressure (`wildlife.ts:465-480`).

## Stage findings and fixes

No engine defect at this stage; the WLD-deer-01 cap and WLD-deer-03 threshold findings concern published constants/advisories. See `findings-and-fixes.md`.

## Positive / negative regression scenarios

- Positive: a scouted planted corn field at day 210 with pressure 0.60 yields factor `1 − min(0.18, 0.6×0.045) = 0.973` and persists reduced `pestQuality`.
- Negative: an unscouted field, or a scouted fallow field, yields factor exactly 1 and unchanged quality.
- Probe status: **not run**.
