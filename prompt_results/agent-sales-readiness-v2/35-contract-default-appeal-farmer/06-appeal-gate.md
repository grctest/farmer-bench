# Appeal gate

## Scope

Does `appeal_contract_default` refuse to clear the marker until the required evidence is present?

## What the design says

- [[lat.md/marketing-channels]] — "Appeals are gated by `appealEvidenceSatisfied` and restore the priced hit through `restoreDefaultReputation`."
- [[lat.md/compliance-trade]] — an appeal must clear the integrity markers a default created.
- `lat.md/marketing-channels` documents the tool as `appeal_contract_default` in the appeal flow.

## Source truth

- Tool: `src/farmbench/tools/registry/market-channels.ts:298` (`marketChannelsToolEntries` order 79, `marketChannelsToolEntries` registered via `tools/registry.ts:173`). It is exposed and reachable in `M/A/E`.
- Preconditions in order:
  1. `buyer` must be on `extendedSystems.marketSalePaths.blacklistedBuyers` — else `VALIDATION_ERROR` `"buyer is not blacklisted"`.
  2. `appealEvidenceSatisfied(state, evidence, { buyer })` — an evidence string is required by the schema (`tools/registry.ts:566`, anyOf `evidence|evidenceType|notes|reason`) → `VALIDATION_ERROR`; failing corroboration → `APPEAL_DENIED` with `evidenceTool: 'file_force_majeure'`.
  3. `state.finance.cashCents >= 25_000` — else `INSUFFICIENT_FUNDS` with `enablingTool: 'borrow_operating_line'`.
  4. A seeded draw: `granted = uniform(seed, 'events', day, rngPhaseCoordinate(year, phase, 'contract_appeal', buyer), 0) < 0.5`. The evidence does **not** change the probability.
- On grant: `blacklistedBuyers` filters out the buyer, `clearBuyerDefaultMarkers` removes the buyer's `buyer_default:` markers, `standing +10` (clamped), `restoreDefaultReputation` adds +30 and decrements `defaults`, and `clearReputationViolations` runs. A 25,000c fee is posted to `marketing` / `cash` whether granted or not.
- On deny: `standing -5`, blacklist and markers stay, fee is kept.
- `appealEvidenceSatisfied` (`marketing-contracts.ts:182`) accepts: a `buyer_default:` marker on one of the buyer's contracts; **or** any `safety_inspection_done:` marker; **or** a `SAFETY_INSPECTION_DONE` notice; **or** a filed force-majeure record with `zeroTicks >= windowTicks`.

## Probe evidence (`--seed 1`)

- `F1`: appeal with no evidence → schema `VALIDATION_ERROR` (required `evidence|evidenceType|notes|reason`).
- `F2`: same buyer, same marker, same evidence string, different day:
  - day 21 → `granted: true`, `reviewDraw: 0.2278`
  - day 22 → `granted: false`, `reviewDraw: 0.6573`
  - both charged `feeCents: 25000`
- `G1` (after the grant): blacklist `[]`, markers left `[]`, standing 45 → 55, reputation 25 → 55, `cashDeltaVsPreAppeal: -25000`.
- `G2`: re-signing after the grant returns `OK`.
- `H1`: a band-blacklisted buyer (score 10) gets `VALIDATION_ERROR` `"buyer is not blacklisted"` even though `buyerStandingBlock` says it is suspended.

## Findings

### F-04 (High) — the appeal grant is a 50/50 seeded coin flip, not an evidence decision

`market-channels.ts:385` computes `granted = draw < 0.5`; the evidence check only decides admissibility. The same well-evidenced appeal is granted on day 21 and denied on day 22 (probe `F2`). This makes the outcome day-dependent and retryable: an agent can call again tomorrow for another 25,000c, and the docs describe the gate as evidence-driven.

**Fix:** derive the outcome from the evidence class (a matching `buyer_default:<contractId>` marker + a matching contract ⇒ grant; an unrelated safety inspection ⇒ partial) and remove the day-seeded `uniform` draw, or publish the acceptance probability in the tool description and key any randomness to the contract so it cannot be re-rolled by waiting a day.

### F-09 (Medium) — unrelated safety/force-majeure evidence satisfies the gate for any buyer

`appealEvidenceSatisfied` (`marketing-contracts.ts:206-215`) returns true for any `safety_inspection_done:` marker, any `SAFETY_INSPECTION_DONE` notice, or a filed force-majeure record, independent of the buyer or the contract. Only when the buyer has contracts does it require a `buyer_default:` marker. So an agent that can file a safety inspection can pass the gate without the default marker the prompt requires.

**Fix:** require the buyer's own `buyer_default:<contractId>` marker (or a persisted non-payment record for that buyer) as the primary corroboration; treat a safety inspection / force-majeure as secondary and buyer-scoped.

### F-08 (Medium) — band-blacklisted buyers cannot appeal

`appeal_contract_default` checks `prior.blacklistedBuyers.includes(buyer)` only (`market-channels.ts:314-317`). A buyer whose score band is `blacklisted` (`score < 15`, `reputationBand` line 98) is blocked by `buyerStandingBlock` (`buyer-standing.ts:210`) but the tool returns `VALIDATION_ERROR` (probe `H1`).

**Fix:** accept `getBuyerStanding(state, buyer).blacklisted` in the precondition and let the grant restore standing/reputation through the same `restoreDefaultReputation` path.

## Status

- Evidence class: `runtime-probed` + `source-verified`.
- Outcome: **partial** — the tool refuses without evidence and clears markers/blacklist when granted, but the grant is a coin flip rather than an evidence outcome, and unrelated safety evidence can satisfy the gate for any buyer.
