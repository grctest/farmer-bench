# 07 — Dominance-seed probe

## Question

Publish with `dominanceSeeds` below 4 (the default is now 4); is it blocked by
the evidence collector or by V7's minimum of 4?

## Answer

Blocked at **all three layers**, with the CLI layer first:

1. **CLI flag min = 4.**
   `parseSeasonEvidenceOptions` calls
   `intFlag('--dominance-seeds', 'dominanceSeeds', 4, 1000)`
   ([src/farmbench/season/cli.ts:592](/workspace/farmer-bench/src/farmbench/season/cli.ts:592)).
   Probe `probes/probe-season-evidence-dominance3.err`:
   `farmbench season evidence --dominance-seeds 3` → exit 2,
   `--dominance-seeds must be a positive safe integer.`
2. **Evidence collector floor.**
   `collectSeasonEvidence(attempts, dominanceSeeds = 4)`
   ([src/farmbench/season/reports.ts:515](/workspace/farmer-bench/src/farmbench/season/reports.ts:515))
   throws `RangeError('season validity evidence requires at least 4 dominance
   seeds (V7 minimum)')` for any value `< 4`.
   Probe `probes/probe-dominance-seam.seed1.out`: `0,1,2,3` threw that message;
   `4` returned `{strategies: 23, seeds: 4, obviousRiskFreeDominant: false}`.
3. **V7 gate minimum.**
   `evaluateDominance`
   ([src/farmbench/validity/gates.ts:1113](/workspace/farmer-bench/src/farmbench/validity/gates.ts:1113))
   requires `strategies >= 4 && seeds >= 4 && !obviousRiskFreeDominant` and a
   verifier recomputation that matches. The same probe fed `collectDominanceEvidence(1..3)`
   into `validityReleaseReport`:
   `seeds=1/2/3` → `v7Pass: false`; `seeds=4` → `v7Pass: true` with
   `recomputed=match`.

## Default value

`collectSeasonEvidence` defaults to `dominanceSeeds = 4`
([src/farmbench/season/reports.ts:515](/workspace/farmer-bench/src/farmbench/season/reports.ts:515)),
`collectDominanceEvidence` defaults to `seeds = 4`
([src/farmbench/validity/exploits.ts:1182](/workspace/farmer-bench/src/farmbench/validity/exploits.ts:1182))
and the production verifier calls `collectDominanceEvidence(4)`
([src/farmbench/validity/production-verifiers.ts:140](/workspace/farmer-bench/src/farmbench/validity/production-verifiers.ts:140)).
**The default now satisfies V7's minimum of 4 without any explicit override.**
The prompt's premise that the default cannot satisfy V7 no longer matches the
tree.

## New incoherence at > 4 seeds

The collector honours a larger requested sweep (`collectDominanceEvidence(5)`
→ `seeds: 5`), but the production verifier always recomputes with 4 seeds, so
V7 rejects the evidence with `recomputed=mismatch` even though the sweep is
stronger. Probe `probes/probe-dominance-seam.seed1.out`
(`productionVerifierMismatchAtFiveSeeds`):

```
evidenceSeeds: 5
v7Pass: false
v7Evidence: "strategies=23; seeds=5; obviousRiskFreeDominant=false; recomputed=mismatch"
```

So the only value that can pass V7 through the production path is exactly 4.

## End-to-end publish probe (seed 1-shaped evidence)

`probes/probe-publish-minimal.summary.json` — `farmbench publish --evidence`
with a four-seed dominance sweep only → exit 1, `allowed: false`,
`reason: gates failed: V1,V2,V3,V4,V5,V6,V8,V9,V13,V10,V11`; V7 passed
(`strategies=23; seeds=4; obviousRiskFreeDominant=false; recomputed=match`).
`farmbench publish` itself recomputed V7 and accepted it; the rest of the gate
set is what blocked publication.

## Fixes

- Thread the requested seed count through `ProductionVerifierInput` →
  `createProductionVerifiers` so it recomputes `collectDominanceEvidence(requested)`
  (or accept any recomputed count `>= 4`).
- Update `lat.md/validity.md#Publication gates` to state the default is 4 and
  the production verifier pins that count.

## Status

- Evidence class: `runtime-probed` (seed-1 module + CLI probes)
- Outcome: below-4 is blocked by CLI flag, collector and V7; default 4 now
  satisfies V7; >4 seeds is inconsistently rejected

