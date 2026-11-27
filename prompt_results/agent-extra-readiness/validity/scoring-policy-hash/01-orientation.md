# Stage 1 — Orientation

What an agent playing `--seed 1` can actually see about the scoring identity that will judge it.

## Intended contract

`lat.md/provenance-integrity.md#Canonical hashing` says canonical JSON + SHA-256 gives stable identity independent of key order, with `[[src/farmbench/engine/scoring.ts#SCORING_POLICY_HASH]]` pinning scoring policy. `lat.md/scoring.md#NAV and outcomes` says scores always carry both holding and forced-liquidation bases. `lat.md/provenance-integrity.md#Cross-linking` says `[[src/farmbench/runner/results.ts#ResultProvenanceSchema]]` lists the bound fields. The intent is that a verifier can re-derive which rule set produced a result.

## Observed through the public tool surface

- `farmbench --help` exposes commands (`run`, `season`, `report`, `verify-run`, …) but no scoring-policy read tool.
- A grep of `src/farmbench/tools/**` and `src/farmbench/public/**` for `SCORING_POLICY_HASH`, `scoringHash`, `policyHash`, `scoringPolicy` found **zero** matches. There is no `get_scoring_policy` tool and no policy field in `get_observation`.
- The authoritative values exist only in source/API constants. The harness probe printed them directly:

```
POLICY_VERSION=farmbench-scoring-v1
POLICY_HASH=0931dc2ff00b29416a7070cbbfe73bc76e93b3726cd72e9886f23456d00f146d
HAIRCUTS={"inventory":0.85,"machinery":0.75,"structures":0.5,"land":0.9,
          "livestock":0.85,"apiary":0.85,"growing":0.85,"perennial":0.85,
          "receivables":1,"prepaid":1,"coop":1,"automation":0.6,
          "sensors":0.5,"waterRights":0.7}
```

- After a season, the identity **is** visible in the on-disk sealed record (`results/...json`): `provenance.scoringHash = 0931dc2f…`, `provenanceFingerprint = eac9926…`, `schemaVersion = 2`. That is an operator/artifact read, not an in-world agent tool call.
- The root README explicitly warns the shipped scripted driver is not reliably profitable and that no-op `run` does not exercise the crop lifecycle, so orientation prose already scopes expectations.

## What works / what is broken

Works: documented identity is concrete (a 64-hex hash, a version string, a published haircut table) and it reaches the persisted artifact (see [04-seal.md](04-seal.md)).

Broken for an agent: the persona cannot discover the policy hash, version or haircuts via any tool call; the only way is source/doc reading outside the game. The orientation guarantee in the prompt is therefore satisfied for an auditor/operator but not for the in-world agent. Fix in [findings-and-fixes.md](findings-and-fixes.md#f7-low--scoring-identity-is-not-orientable-through-the-public-tool-surface).

## Live-caller evidence

`SCORING_POLICY_HASH` production callers: `src/farmbench/season/attempt.ts:24` (import) and `:291` (`scoringHash: SCORING_POLICY_HASH`). No tool/registry caller exists, which is a negative caller-chain result supporting the finding.
