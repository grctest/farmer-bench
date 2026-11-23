# Stage 2 — Outcome helpers

The prompt suspected `contractRollOutcome`, `contractCancelOutcome` and `forceMajeureClaimStatus` were pure decision helpers whose fees and evidence gates are never applied by the registry tools. **That specific suspicion is false**: all three have live production callers in `advanced-systems.ts`. They remain *pure calculators* — they validate inputs and return economics/status, never mutate state — so the settlement correctness depends entirely on their callers, which Stages 4–6 audit.

## What works

- `contractRollOutcome` (`src/farmbench/engine/marketing-contracts.ts:973-1005`) validates positive quantity, safe-integer positive prices and a non-negative whole-cent fee, then returns `feeCents`, `priceDeltaCents`, `netCents` and a `detail` string. Live caller: `src/farmbench/tools/registry/advanced-systems.ts:907-912` inside `roll_forward_contract`. [[lat.md/marketing-channels#Forward contracts and collections]]
- `contractCancelOutcome` (`marketing-contracts.ts:1020-1056`) derives `buybackCents` from spot **plus** `FORWARD_SHORTFALL_PENALTY_CENTS_PER_UNIT` (15¢/unit, `:40`) and defaults its fee to `htaShortfallCancellationFeeCentsPerBu() * quantity` (`:1037-1039`). Live caller: `advanced-systems.ts:1039-1044` inside `cancel_forward_contract`.
- `forceMajeureClaimStatus` (`marketing-contracts.ts:1070-1095`) returns `NOT_FILED`, `ACT_OF_GOD` or `EVIDENCE_MISSING` from three booleans. Live caller: `advanced-systems.ts:1176-1180` inside `claim_force_majeure`.
- All three are covered by a unit test (`tests/unit/engine/crop-protection-harvest-settlement.test.ts:293-332,409-415`) that asserts their maths and non-`any` types.
- The `@lat:` code ref on the module ties it to the published forward-contract concept: `marketing-contracts.ts:36` → [[lat.md/marketing-channels#Forward contracts and collections]].

## What is broken or missing for an AI agent

- The helpers are pure and the live callers are the only place fees land, so **correctness is not locatable at the helper**: an agent or test that calls `contractRollOutcome` directly sees a correct `feeCents` but no cash effect. The docs' framing ([[lat.md/marketing-channels#Forward contracts and collections]]) names the helpers as the roll/cancel mechanics without naming the registry tools that settle them.
- `forceMajeureClaimStatus` is correctly called, but its `filed` input is sourced from a state seam no producer writes (`advanced-systems.ts:1177`, `recorded?.filed === true`); see Stage 6. A helper being live does not make its outcome reachable.
- The helpers accept caller-provided fee overrides (`feeCentsPerUnit` at `marketing-contracts.ts:977,990-991`; `cancelFeeCents` at `:1024,1037-1039`), so the helper itself will happily price a non-published fee. The "published fee" invariant is enforced only by *omitting* the override.

## How to fix

- Keep the helpers pure but route their fee arguments from engine state only: have the registry tools pass the calibrated helper values unconditionally and drop the caller `feeCentsPerUnit`/`cancelFeeCents` inputs (Stage 3 fix).
- Update [[lat.md/marketing-channels#Forward contracts and collections]] to name the settling tools (`roll_forward_contract`, `cancel_forward_contract`, `claim_force_majeure`) alongside the helpers so an agent can trace intent to effect.
- Add a dispatcher-level test that invokes each tool and asserts both the returned outcome numbers and the resulting ledger/state delta, rather than helper-only unit tests.

## Evidence

Source-verified caller chains: `marketing-contracts.ts:36,40,973-1005,1020-1056,1070-1095`; `advanced-systems.ts:21-23,907-912,1039-1044,1176-1180,1715-1717`; `tests/unit/engine/crop-protection-harvest-settlement.test.ts:293-332,409-415`. Runtime dispatcher probe unavailable (see folder README / F-08).
