# Stage 2 — Inspection

`underwriterInspection` computes a premium uplift and exclusions from upkeep debt and missing records, but no source caller invokes it; the advertised inspection gate and enabling path are absent. Evidence: **source-verified**. Finding: INS-02.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | Fail | no tool action named inspection; not in `insuranceToolEntries` |
| Reachable | Fail | no caller path reaches the helper |
| Executed | Fail | helper defined at non-crop-insurance.ts:264 only |
| Effective | Fail | `premiumUpliftPct`/`exclusions`/`renewalOffered` never applied to a policy |
| Observable | Fail | no inspection status or enabling tool published |
| Settled/durable | N/A | no state written |
| Repeatable | N/A | pure helper, no loop |

## Complete trace

- **Public tool / action:** none. The helper is re-exported from `public/engine.ts:873` and `public/engine-production.ts:28` but not registered in any tool entry.
- **Registration / predicate:** absent from `insuranceToolEntries` and every registry handler.
- **Handler:** none.
- **Engine mutation:** would return `{premiumUpliftPct, exclusions, renewalOffered}` from `underwriterInspection:264-286`, but no caller consumes the result.
- **Scheduler / Night:** none.
- **Persisted state / invariants:** none.
- **Observation / alert:** none.
- **Ledger / NAV:** no inspection premium uplift is ever charged; upkeep debt and missing records therefore do not affect non-crop terms.
- **Source symbols:** `non-crop-insurance.ts#underwriterInspection:264`; only other references are `tests/unit/engine/credit-insurance-specialty-contracts.test.ts:211` and public re-exports.
- **Evidence class:** source-verified (no live caller); committed-artifact for `lat.md/information-programs.md#Insurance` which describes the policy as an enterprise with notices/inspection.

## Finding

- **INS-02 (High):** wire `underwriterInspection` into policy purchase/renewal with an `enablingTool` (e.g. `run_underwriter_inspection`) and apply its uplift/exclusions to the quote. Fix and regressions in [findings-and-fixes.md](findings-and-fixes.md).

## Renewal (current source)

Renewed 2026-11-30: INS-02 open — `underwriterInspection` has no live caller. Current symbols: `claimNoticeMet`, `noticedLossDay`, `underwriterInspection` (0 callers), `indemnityCentsFromPolicy`. Historical stage analysis above is retained.
