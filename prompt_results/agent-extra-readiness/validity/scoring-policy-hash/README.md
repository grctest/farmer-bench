# Scoring-policy-hash farmer - audit index

Lens: **scoring identity is bound into sealed result provenance, and public artifacts must not disclose seeds.**
Repository: `/workspace/farmer-bench` (read-only audit).

## Method and constraints

- No tests, benchmark suites or season simulations were executed. Evidence is
  static: design docs, source reads, symbol/caller traces.
- Where the prompt asks for a `--seed 1` dispatcher probe or a tamper harness,
  this report cites a **file/symbol-level live-caller chain** instead. The
  prompt permits either form of evidence, and the operator brief for this run
  requires the static form.
- Only non-test `lat.md` docs plus the root `README.md` were read, as scoped by
  the prompt. No `plans/`, `deferred/`, `lat.md/tests/**` or `lat.md/.cache/**`
  material is used as evidence.
- Every finding has an id (`SP-01` ...), a severity and either a
  `file#symbol` pair with its caller chain or a probe description.

## Stage documents

| Stage | Document | Verdict in one line |
|---|---|---|
| 1. Orientation | [01-orientation.md](01-orientation.md) | Haircuts are partly inferable from `get_nav_breakdown`; hash and version are not exposed anywhere. |
| 2. Scoring run | [02-scoring-run.md](02-scoring-run.md) | `scoreFarmRun` is the authoritative scorer, but it never consumes the policy identity it is supposed to track. |
| 3. Policy identity | [03-policy-identity.md](03-policy-identity.md) | The hash binds both haircut tables and the version, but only a subset of score-affecting inputs. |
| 4. Seal | [04-seal.md](04-seal.md) | The sealed v2 fingerprint carries `scoringHash`, but verification never anchors it to the live policy. |
| 5. Tamper probe | [05-tamper-probe.md](05-tamper-probe.md) | Score/provenance edits are detected; `runNumber`, `baseSeed`, `conduct` and `stewardship` are not. |
| 6. Version binding | [06-version-binding.md](06-version-binding.md) | Version changes propagate through the hash, but no surface reports the version and no check enforces a bump. |
| 7. Seed-disclosure probe | [07-seed-disclosure-probe.md](07-seed-disclosure-probe.md) | The assertion rejects leaks under public keys and private-key names; the default leaderboard path can scan an empty seed set. |
| 8. Evidence and settlement | [08-evidence-and-settlement.md](08-evidence-and-settlement.md) | Scoring identity travels in attempt manifests and sealed cards, then is dropped by the season leaderboard path. |

## Findings

[findings-and-fixes.md](findings-and-fixes.md) carries the full severity-ranked
set with exact file/symbol fixes.

Counts: **High 3, Medium 9, Low 6** (18 findings).

- High: SP-01, SP-02, SP-03
- Medium: SP-04, SP-05, SP-06, SP-07, SP-08, SP-09, SP-10, SP-11, SP-12
- Low: SP-13, SP-14, SP-15, SP-16, SP-17, SP-18

## Core verdict

`SCORING_POLICY_HASH` is not cosmetic: it has live callers in attempt
provenance, portable provenance and the V1 fairness verifier, and a resume
refuses a changed hash. But the end-to-end guarantee is incomplete: the hash
covers only part of the policy, the scoring function does not read it, the
sealed-result verifier does not compare it to the live value, and the season
leaderboard path drops provenance before publication.
