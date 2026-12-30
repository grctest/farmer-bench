# Prompt: The scoring-policy-hash farmer

Audit of FarmBench agentic readiness under one lens: **scoring identity is bound into sealed result provenance and public artifacts must not disclose seeds**. Re-derived from current source and fixed-seed (`--seed 1`) runtime probes on 2026-12-30.

## Verdict

**Blocked — not launch-ready for this slice.**

- The scoring policy identity itself is correct and live: `SCORING_POLICY_HASH` binds `SCORING_POLICY_VERSION`, both haircut tables (`FORCED_LIQUIDATION_HAIRCUTS` and holding-at-par), the outcome→basis rule and the quality-basis constants, and it feeds sealed provenance and V1 fairness.
- The unit-level safety helpers work: `verifySealedRunResultRecord` rejects every tampered field we tried, and `assertPublicArtifactDisclosesNoSeed` rejects seeds under known keys, unknown keys and free text (and V12 fails closed on a leak).
- **However, the production sealing path cannot produce a sealed result card for a real seed-1 run.** `scoreFarmRun` emits `fieldTileNavCents` and `npcCapacityAdjustmentCents`, which `NavBreakdownSchema` (with `additionalProperties: false`) does not declare. `finishManagedRun` / `createRunResultRecord` throws, which turns a real `executeAttempt` into a harness failure. No sealed card, no provenance fingerprint, no season result.
- The agent-facing tool surface hides the scoring identity: `get_observation`, `get_nav_breakdown` and `get_validity_status` do not expose the policy hash or version, and `get_nav_breakdown` reports a holding NAV (22,102,280c on seed 1) that does not equal the authoritative `scoreFarmRun` mark (22,143,014c) because it calls `computeDetailedNav` without the opening state.

## Evidence summary

| Stage | Check | Evidence class | Result |
|---|---|---|---|
| 1 Orientation | policy hash/version/haircuts visible to agent | runtime-probed (`probe-01`) | **fail** — not exposed |
| 2 Scoring run | seed-1 365-day scoring on authoritative function | runtime-probed (`probe-02`, CLI `run`) | **pass (scoring)**, NAV tool mismatch |
| 3 Policy identity | hash binds version, both haircut tables, quality basis | runtime-probed (`probe-01`, `probe-04`) | pass |
| 4 Seal | sealed record carries scoring identity | runtime-probed (`probe-03`, `probe-06`) | **fail** — schema rejects real score |
| 5 Tamper probe | tampered sealed record rejected | runtime-probed (`probe-03`) | pass (helper), unreachable in prod because of 4 |
| 6 Version binding | version change alters sealed identity; gates catch it | runtime-probed (`probe-04`) | pass at V1/portable, single-record check is local-only |
| 7 Seed-disclosure probe | leaked seed rejected; V12 blocking | runtime-probed (`probe-05`) | pass; empty seed set passes (noted) |
| 8 Evidence and settlement | identity travels with results; seeds stay out | runtime-probed (`probe-06`) | **blocked** by stage 4 |

Anchors checked: 7/7 source symbols resolve; 3/3 `lat.md` references resolve; pinned helpers have live callers.

## Report contents

- [verification.md](verification.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [01-orientation.md](01-orientation.md)
- [02-scoring-run.md](02-scoring-run.md)
- [03-policy-identity.md](03-policy-identity.md)
- [04-seal.md](04-seal.md)
- [05-tamper-probe.md](05-tamper-probe.md)
- [06-version-binding.md](06-version-binding.md)
- [07-seed-disclosure-probe.md](07-seed-disclosure-probe.md)
- [08-evidence-and-settlement.md](08-evidence-and-settlement.md)
- `probes/` — fixed-seed probe source and recorded output

## Method

- Evidence classes: `runtime-probed` where a probe output is cited; `source-verified` where a symbol/caller chain is cited.
- Probes are fixed to seed `1` and use only in-process/public surfaces; no live model provider was invoked (`MockProvider` only for the production-attempt probe).
- Probe scripts live under `probes/` and can be re-run with `bun <script>`.

