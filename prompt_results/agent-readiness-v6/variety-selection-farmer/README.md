# The variety-selection farmer

Audit of `prompts/scenario-prompts/56-variety-selection-farmer.md` against the current tree,
re-derived **2026-12-29** from source and remediated **2026-12-31**.

## Evidence baseline (applies to every file in this folder)

| Field | Value |
|---|---|
| Evidence class | `source-verified`; two pure non-mutating boundary reads marked `runtime-probed (pure boundary read)` plus targeted regression tests (2026-12-31) |
| Seed | none — no fixed-seed public-dispatcher 365-day probe was authorized or executed |
| Ruleset | `realism_v1` (`src/farmbench/engine/state/advanced-systems-state.ts#RulesetId` default in `run-config.ts:236`) |
| Opening scenario | canonical `buildStartingState` opening (standard difficulty, 10,000,000-cent capital, crop-only farm); not executed in this pass |
| Active domains | `farm` (+ `machinery`/`storage` only if the opening state carries machines/structures) — `engine/active-domains.ts#activeDomains` |
| Horizon | 365 days / 1,460 ticks; four-phase M/A/E/N clock |

No 365-day dispatcher/Night/live-model probe was performed. Boundary reads prove schema acceptance,
and the 2026-12-31 regression tests exercise the affected tool/engine paths directly.

## Overall verdict (post-remediation)

**Fully functional in source.** All eleven open findings (VS-01, F-VS-01 … F-VS-10) are implemented
and verified against the current tree; the variety-selection tech tree is wired end-to-end across all
seven stages. A fixed-seed 365-day persona run was not executed, so economic viability is still not
claimed.

- **Technical support:** source-verified implemented across all seven stages; 0 Critical, 0 open High,
  0 open Medium, 0 open Low. Regression coverage lives in
  `tests/unit/agent-readiness-v6-variety-selection-farmer.test.ts`.
- **Economic result:** **not re-probed**. Source shows the seed-premium/deposit/refund,
  class/compaction/stone/lime→yield/grade, and specialty-premium chains exist and settle through
  persisted state, but no 365-day run was exercised, so persona profitability is not claimed.

## Stage verdicts (post-remediation, source-verified)

| Stage | Document | Verdict |
|---|---|---|
| 1. Orientation | [stage-01-orientation.md](stage-01-orientation.md) | Functional in source; F-VS-01/F-VS-02 fixed |
| 2. Ranking | [stage-02-ranking.md](stage-02-ranking.md) | Functional in source; F-VS-01 fixed, VS-01 field-stress/destination/persisted decision implemented |
| 3. Ordering | [stage-03-ordering.md](stage-03-ordering.md) | Functional in source; F-VS-05/F-VS-06/F-VS-08 fixed |
| 4. Planting | [stage-04-planting.md](stage-04-planting.md) | Functional in source; F-VS-04 once-keyed, F-VS-09 shared stress reweighting |
| 5. Stewardship | [stage-05-stewardship.md](stage-05-stewardship.md) | Functional in source; F-VS-03 planted-refuge backing, F-VS-04, F-VS-05, F-VS-07 fixed |
| 6. Soil interaction | [stage-06-soil-interaction.md](stage-06-soil-interaction.md) | Functional in source; F-VS-02 fixed |
| 7. Profit | [stage-07-profit.md](stage-07-profit.md) | Source-verified mechanics; persona economics not re-probed |

## Pre-remediation snapshot (2026-12-29 audit, preserved)

The audit below was taken before the 2026-12-31 remediation pass. It is retained as original evidence;
the post-remediation status is the section above and `findings-and-fixes.md#implementation-status`.

**Partially functional** — the variety-selection tech tree is implemented end-to-end in source for all
seven stages, but the provider surface silently rejects two inputs the ranking/soil reads advertise
(F-VS-01, F-VS-02), the refuge obligation is satisfied by caller-supplied acre numbers rather than a
planted record (F-VS-03), the ranking itself still has no field-stress or market-destination input
(VS-01), and no fixed-seed 365-day run was executed.

- **Technical support:** source-verified implemented across all seven stages; 0 Critical, 3 High
  (F-VS-01, F-VS-02, F-VS-03), 3 Medium open (VS-01, F-VS-04, F-VS-05), and 5 Low.
- **Economic result:** **not re-probed**.

| Stage | Document | Pre-remediation verdict |
|---|---|---|
| 1. Orientation | [stage-01-orientation.md](stage-01-orientation.md) | Functional in source; F-VS-01/F-VS-02 schema defects |
| 2. Ranking | [stage-02-ranking.md](stage-02-ranking.md) | Partially functional in source; F-VS-01 and VS-01 |
| 3. Ordering | [stage-03-ordering.md](stage-03-ordering.md) | Functional in source; F-VS-05/F-VS-06/F-VS-08 |
| 4. Planting | [stage-04-planting.md](stage-04-planting.md) | Functional in source; F-VS-04/F-VS-09 |
| 5. Stewardship | [stage-05-stewardship.md](stage-05-stewardship.md) | Partially functional in source; F-VS-03/F-VS-04/F-VS-07 |
| 6. Soil interaction | [stage-06-soil-interaction.md](stage-06-soil-interaction.md) | Functional in source; F-VS-02 |
| 7. Profit | [stage-07-profit.md](stage-07-profit.md) | Source-verified mechanics; persona economics not re-probed |

## Report contents

- [verification.md](verification.md) — anchor resolution, boundary reads, evidence ledger
- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings with fixes and regressions
- [stage-01-orientation.md](stage-01-orientation.md)
- [stage-02-ranking.md](stage-02-ranking.md)
- [stage-03-ordering.md](stage-03-ordering.md)
- [stage-04-planting.md](stage-04-planting.md)
- [stage-05-stewardship.md](stage-05-stewardship.md)
- [stage-06-soil-interaction.md](stage-06-soil-interaction.md)
- [stage-07-profit.md](stage-07-profit.md)

## Method

- Started at `TOOL_REGISTRY` and followed `providerVisibleTools` / `exportToolSchemas` /
  `availableToolsForState` / `validateToolArgs` / `normalizeToolArgKeys` / `invokeTool`.
- Traced each named handler through engine mutation, scheduler/Night caller, observation, ledger,
  NAV and invariants; grepped every named helper for production callers.
- Re-derived prior statuses (VS-01, VS-02, F-01) from current source; prior reports were not proof.
- Did not run `bun test`, the full check chain, or a live model provider; did not modify `src/`,
  tests, catalogs, config, or `lat.md/` during the 2026-12-29 audit.

## Remediation pass (2026-12-31)

The remediation pass fixed every open finding in source, added
`tests/unit/agent-readiness-v6-variety-selection-farmer.test.ts`, updated two stale guard fixtures
and the touched `lat.md` sections, and ran the narrow test/format checks recorded in
[verification.md](verification.md). It did not run the full suite or a 365-day seeded run.
