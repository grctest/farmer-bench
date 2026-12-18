# 05 - Residue coupling

Call `residueTestOutcome` through the public sale surface: does lineage affect
the outcome?

**Answer: weakly, and only on one branch.** Lineage (`traceable`) changes the
foreign-matter risk from 0 to 0.2. It never changes the residue risk, which is
driven only by an active treatment withdrawal. On seed `1`, 100 saleable lot
identities produced 0 rejections for traced lots, 19 for untraced lots and 67
for withdrawal-active lots. For many individual lots - including `L-probe-1` -
a traced and an untraced lot settle identically.

## Docs cited

- `lat.md/compliance-trade.md` (Food safety).
- `lat.md/scoring.md` (Settlement trust boundaries).
- `lat.md/livestock.md` (Herd detail and withdrawal chain).

## Source chain (source-verified)

1. `src/farmbench/engine/food-safety.ts#residueTestRequired` (lines 47-51) is a
   static authority: every `RESIDUE_TESTED_PRODUCTS` id plus any `processed_*`.
   A caller cannot opt out.
2. `src/farmbench/engine/food-safety.ts#residueTestOutcome` (lines 252-321):
   - `residueRisk = withdrawalActive ? 0.65 : 0` (lines 273-275);
   - `foreignMatterRisk = traceable === false ? 0.2 : 0` (lines 276-279);
   - draws are addressed by `productId:lotId` on the `events` stream at day 0,
     phase `stable` (lines 280-295), so a lot cannot be re-rolled by retrying on
     another day or phase;
   - a persisted result short-circuits everything (line 263).
3. `src/farmbench/engine/food-safety.ts#residueTestAcrossLots` (lines 353-404)
   runs the draw per saleable lot and passes `traceable: traceabilityComplete(lot)`
   (line 382) plus any persisted result (lines 383-389).
4. `src/farmbench/engine/food-safety.ts#lotWithdrawalProbe` (lines 188-213)
   scopes the withdrawal to the lot's own source herds when lineage is complete;
   an untraceable lot falls back to the species-wide withdrawal check.
5. Sale-side callers: `src/farmbench/tools/registry/markets.ts` lines 1048-1074
   (`sell_product`), `src/farmbench/tools/livestock/registry-livestock-sales.ts`
   lines 799-816, `src/farmbench/engine/livestock-sale-gate.ts` lines 185-225,
   `src/farmbench/tools/registry/food-safety-residue-lab.ts` lines 264-271
   (`run_residue_test`).

<a id="probe-a"></a>
## Probe A - fixed-seed residue outcome

Seed `'1'`, product `eggs`, 100 lot ids `L-freq-0..99`, no withdrawal:

```
{ tracedFail: 0, untracedFail: 19, withdrawalFail: 67 }
```

Single lot `L-probe-1`, all four combinations:

```
{"traceable":true,"withdrawalActive":false,"tested":true,"passed":true,"reason":"OK","riskPct":0}
{"traceable":true,"withdrawalActive":true,"tested":true,"passed":false,"reason":"RESIDUE","riskPct":65,"fineCents":30000}
{"traceable":false,"withdrawalActive":false,"tested":true,"passed":true,"reason":"OK","riskPct":0}
{"traceable":false,"withdrawalActive":true,"tested":true,"passed":false,"reason":"RESIDUE","riskPct":65,"fineCents":30000}
```

Reproduce with
`residueTestOutcome({seed:'1', productId:'eggs', lotId, clock, withdrawalActive, traceable})`
from `src/farmbench/engine/food-safety.ts`. Seed `1` is the default fixed seed
(`src/farmbench/settings.ts#resolveSeed`).

Interpretation:

- Withdrawal is a strong, deterministic-in-expectation rejection (65% per lot).
- Lineage is a 20% chance on one branch only, and the two draws are independent
  coordinates. A traced lot can never fail on residue with no withdrawal; an
  untraced lot can fail only on foreign matter.
- For every lot that can actually be sold, both risks are zero: the sale gates
  refuse untraceable and withdrawal-active lots first, so a traceable,
  withdrawal-free lot always passes. The seeded test at the sale surface
  therefore cannot reject; it only persists passes (worth +100 NAV each).
- Because the outcome is persisted on first test, a later lineage improvement
  cannot change it: `lotConsumptionBlock` lines 917-931 prefer
  `lot.residueTestResult` over a fresh draw. A lot screened while untraceable
  keeps the untraceable-risk result forever, and a lot screened clean before a
  treatment keeps the clean result at the lot gate (the separate livestock
  withdrawal gate and apiary clock still apply).

## What is broken or missing for an AI agent

- The docs describe lineage as shaping the residue outcome; in code it only
  toggles a foreign-matter risk band. An agent cannot learn "keep custody to
  avoid residue rejection" because custody does not affect residue detection.
- The residue screen is the only traceability-adjacent mechanic that moves cash
  and standing, and it does not read chain-audit records at all.
- Persisted short-circuit prevents remediation from changing an already-tested
  lot's outcome.

## How to fix

- `food-safety.ts#residueTestOutcome`: if lineage is meant to reduce risk, make
  it a deterministic input (for example, refuse to test an untraceable lot
  until custody is repaired, or apply a documented multiplier to both risks),
  and document it in `compliance-trade.md`.
- `food-safety.ts#lotConsumptionBlock` lines 917-931: when a persisted result is
  a failure and the lot is now traceable/withdrawal-free, allow a re-test
  (new sample id) instead of freezing the old outcome.
- Either drop the `traceable` argument from the residue draw and handle lineage
  at the gate, or keep it and publish the 0.2 branch in the agent-facing docs.
