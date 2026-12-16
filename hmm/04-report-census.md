# Report census: prompt_results + gameplay_ux_reports

> Location: `/workspace/farmer-bench/hmm/`.

What was read, how much, and what the corpus says in aggregate. Finding ids refer to the sweep digests and are re-used in [05-prioritized-backlog.md](./05-prioritized-backlog.md).

## Corpus

| Folder | Files | Size | Swept |
|---|---|---|---|
| `prompt_results/` | 7,221 | 29 MB | all 7 groups: agent-environmental-readiness-v2, agent-extra-readiness, agent-readiness-v6, agent-sales-readiness-v2, consequences, entity-readiness, testing-readiness |
| `gameplay_ux_reports/` | 752 (growing - Playwright is adding more) | 14 MB | all 8 groups: consequences, environmental-prompts, extra-prompts, plan-prompt, sales-prompts, scenario-prompts, testing_prompts, walkthroughs |

Method: 18 parallel deep-audit passes read every file in scope (each in its own context), extracted verdicts and findings, deduped by theme, and spot-checked source citations against `src/`. `lat.md` (all 58 design pages + 24 test specs) was already fully in context from the earlier analysis passes and was used to judge intent. No tests were run; nothing was modified.

**Queued (in flux at read time, still being written by another process - re-sweep later):** `gameplay_ux_reports/extra-prompts/information/{09,13,14,15,16,17}` and `extra-prompts/integrity/{01..06}`. Everything else is covered.

## Aggregate verdicts (as reported)

- Almost nothing is rated fully ready. Across groups: "partially functional/supported" dominates (hundreds of personas/entities/screens), "not functional/supported" is rare (single digits), "ready/fully functional" is rare (~20 packs).
- `consequences` audits: 58 reports, 580 gates - 189 PASS, 30 PARTIAL, 0 FAIL, 10 NOT VERIFIED; 179 findings (31 High / 79 Medium / 69 Low / 0 Critical).
- `agent-extra-readiness`: 105 personas, 533 findings (7 Critical / 65 High / 212 Medium / 248 Low).
- `agent-readiness-v6`: 116 personas, all "partially functional" except a handful; per-persona verdicts and findings in the two half-sweeps.
- `agent-sales-readiness-v2`: 72 personas, 263 findings (7 High / 87 Medium / 169 Low).
- `entity-readiness`: 254 entities across 27 groups, ~all "partially functional", 1 "not functional" (conservation easement economics), 1 "fully functional" (food bank).
- `testing-readiness`: 58 audits, 7 READY, 23 READY-WITH-GAPS, 27 PASS-WITH-NOTES, 1 GAPS-FOUND.
- `walkthroughs`: 326 sub-reports, 2,912 criterion rows - 728 met / 1,879 partial / 305 unmet.
- `gameplay_ux plan-prompt`: 1,278 findings in one half alone; every report "partially supported" except a handful.
- **The one universal finding:** every entity/persona audit says economic viability is *not established* - there is no fixed-seed proof that any enterprise is profitable. This is the corpus's dominant theme, not a code bug. By product decision it is deferred to the back of the queue (see [05-prioritized-backlog.md](./05-prioritized-backlog.md), "Deferred by product decision"), so it is tagged for later tuning rather than triaged into the functional backlog.

## What the corpus is good at

- Consistent per-entity structure (README verdict, stage docs, findings-and-fixes, verification).
- Most findings cite exact source symbols and are source-verified; in the sweeps ~200 citations were spot-checked and the large majority CONFIRMED - failures were usually line-number drift, not wrong claims.
- The `gameplay_ux` reports double as product specs (proposed UX, acceptance criteria, accessibility, mental model), so they are directly usable as a UI backlog.

## What weakens the corpus

1. **No severity standard** across families (prompt_results uses F1-H/M/L, other groups use domain ids, gameplay_ux has none). Severity in the digests is partly inferred.
2. **Verdict calibration is inconsistent** - a Critical finding can sit under "partially functional" in one pack and "not functional" in another.
3. **Line references drift** quickly; content usually holds, exact lines often do not.
4. **Duplication is heavy** - the same root cause is filed under many personas (e.g. HPAI, housing caps, honey residue, disposal compounding), and some packs copy another pack's findings.
5. **Some findings are evidence debt, not defects** - "no committed probe/artifact" is a missing regression test, not broken behaviour.
6. **Markers go stale** - several `test.fail` markers now unexpectedly pass, and a handful of claims did not survive verification (see [05](./05-prioritized-backlog.md), "Report claims that did not survive verification").

## How this maps onto hmm findings

Many of my independently derived findings are re-reported here, several by dozens of personas - which raises confidence in them. Examples: grid quarter-day accounting (B1), honey storage caller climate (D2), disposal compounding one-shot (B18), predation kills without write-off (B5), V1 never receiving attempts (A2), batch not transactional, process-global zone deltas (H8), bloom-calendar month math (B6), dry-off authority split, perennial bearing horizon outside a 1-year run, winter wheat unreachable in 365 days, unregistered result codes (D1), and the `lat.md` batch-rollback drift (G6). The crosswalk is in [05-prioritized-backlog.md](./05-prioritized-backlog.md).
