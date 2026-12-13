# Verification - bankruptcy terminal freeze (re-run)

Source-only re-run. No dispatcher probe, season, or live provider was run; runtime not
re-probed. Evidence classes: source-verified (file:line) and committed-artifact (tests).

## Verified

| Claim | Evidence |
|---|---|
| One bankruptcy authority | `src/farmbench/engine/scoring.ts:1817-1838`; callers `:1073`, `:1328`; `src/farmbench/runner/dispatcher.ts:1207`; `src/farmbench/runner/dispatcher-scripted.ts:89`; `src/farmbench/tools/registry/finance.ts:1665` |
| Caller-supplied outcome overridden | `scoring.ts:1326-1329`; `tests/unit/scoring/nav-basis.test.ts:44-56` |
| Engine freezes a bankrupt run | `src/farmbench/engine/facade.ts:340-342`; `src/farmbench/runner/phase-advance.ts:299-326` |
| Guard predicate is name-prefix based | `src/farmbench/runner/invoke-guards.ts:18-20` |
| `get_advice` is a mutating `get_` tool | `src/farmbench/tools/registry/info-advice.ts:238-243`, `626-645`, `681-691` |
| Guard applied in dispatcher | `src/farmbench/runner/dispatcher.ts:1206-1216` |
| Guard test only covers names | `tests/unit/runner/invoke-guards.test.ts:7-17` |
| `availableTools` empty when bankrupt | `src/farmbench/runner/dispatcher.ts:1632-1634` |
| Provider loop treats empty list as terminal | `src/farmbench/providers/session.ts:598`, `1172` |
| `get_insolvency_status` publishes reason | `src/farmbench/tools/registry/finance.ts:1657-1690` |
| Snapshot NAV uses forced basis when bankrupt | `src/farmbench/engine/facade.ts:399-406`, `408-432`; `tests/unit/scoring/nav-basis.test.ts:57-70` |
| Scoring NAV additionally applies NPC adjustment | `src/farmbench/engine/scoring.ts:1279-1299`, `1346-1372` |
| Guard precedence doc differs from code | `lat.md/runner-internals.md:29` vs `dispatcher.ts:1099-1113`, `1163-1183`, `1206-1216` |
| Credit/lender views omit bankruptcy reason | `tools/registry/finance.ts:1348`, `1627-1646` |

## Not verified

- No bankrupt session was driven and no `get_advice` call was attempted: forbidden by the
  re-run rules. Fixed setup if run later: seed 1, drive to bankruptcy, invoke `get_advice`
  with a paid source in the morning, compare `session.run.state` before/after, and compare
  `snapshot(run).navCents` with `scoreFarmRun(opening, terminal).terminal.total`.
- No season was run, so no `--seed 1` dispatcher probe result exists in this audit.

## Queries used

- `grep -rn "bankruptcyReason(" src/farmbench --include=*.ts`
- `grep -rn "availableTools(" src/farmbench --include=*.ts`
- `grep -rn "isTerminatedCallBlocked" src --include=*.ts`
- `grep -rn "readOnly: false" src/farmbench/tools/registry/*.ts`
- `grep -n "npcCapacityNavAdjustmentCents|withNpcCapacityAdjustment" src/farmbench/engine/scoring.ts`
- `grep -n "lienSaleGuard"` (cross-lens context, not used here)
- reads of `scoring.ts` (reason, score), `invoke-guards.ts`, `dispatcher.ts` (guard order,
  availableTools), `info-advice.ts`, `finance.ts` (insolvency/credit/lender), `session.ts`,
  `facade.ts` (snapshot), `nav-basis.test.ts`, `invoke-guards.test.ts`.
