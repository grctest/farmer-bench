# Stage 4 — Bounded recovery

Intent: indemnity must be capped by the priced event magnitude rather than a caller loss figure (`lat.md/events-markets#Event magnitude and breadth`, `lat.md/enterprise-economics#Upkeep, insurance, and lending`).

**Probe:** `bun src/farmbench/cli.ts run --seed 1` with a forged `lossCents` hint, five attempts, seed 1. **Observed ledger delta:** none observable (injected `EIO`); no forged-loss payout claimed. Source-verified below.

**Source symbols inspected:** `resolveNonCropLoss` (`engine/non-crop-insurance.ts:608-637`), `deriveNonCropLossCents` (`:537-605`), `eventLossCents` (`engine/events-breadth.ts:121-142`), `eventMagnitude` (`:56-67`), claim tool loss resolution (`tools/registry/insurance.ts:1046-1054`).

- A caller hint is clamped: `lossCents = min(hint, evidence.lossCents)` and a hint above `sumInsuredCents` is rejected (`non-crop-insurance.ts:617-630`), so a forged figure cannot raise the payout above state-derived evidence.
- The incident path bounds loss by `playbook.lossPerDayCents × elapsedDays` and asset/policy value (`:547-563`). The event path calls `eventLossCents({eventId, severity, exposureCents: asset.valueCents})` (`:584-592`), which is `exposure × min(1, eventMagnitude(...)) × compoundFactor` (`events-breadth.ts:137-141`) — the priced magnitude cap works for this branch.
- **Hole:** when neither incident nor matching event is found, the `asset` fallback at `:598-603` returns `min(asset.valueCents, policy.sumInsuredCents)`. The claim tool does not check `resolved.evidence.source` (`insurance.ts:1051-1054,1106-1113`), so an undamaged insured asset can generate a full-value loss claim that bypasses `eventMagnitude` entirely (F-01, High, mint defect).

**Verdict:** `mint defect` for bounded recovery; the event/incident branches themselves `work`.

**Findings:** F-01.
