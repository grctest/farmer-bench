# EQIP cost-share — program entity audit (`eqip`)

Static audit of the FarmBench `eqip` conservation cost-share program for agentic
readiness, re-derived from the current tree on 2026-12-29 for
`prompts/plan-prompt/program-08-eqip-cost-share.md`.

## Fixed audit configuration

| Item | Value | Evidence class |
|---|---|---|
| Seed | `1` (runner default, `src/farmbench/runner/scripted.ts:955`) | source-verified |
| Ruleset | `realism_v1` (only `RulesetId`, `src/farmbench/engine/state/advanced-systems-state.ts:18`) | source-verified |
| Opening scenario | `buildStartingState(loadCatalogBundle())` — one leased 40-ac parcel `home_place_40`, one field `F-001` (40 ac) | source-verified |
| Horizon | 365 days, 1,460 ticks, 4 phases (`morning`/`afternoon`/`evening`/`night`) | source-verified |
| Runtime probe | **none** (no fixed-seed dispatcher probe; `runtime-probed` not claimed) | — |

## Verdict

**Enforced (implemented 2027-01-02)** — the original 2026-12-29 audit found the
EQIP path partially functional (EQ-01..EQ-12). Every finding has since been
fixed at the root cause and verified with targeted bun tests; the original audit
stage evidence below is preserved for history. See
[findings-and-fixes.md](findings-and-fixes.md#implementation-status-2027-01-02)
for the per-finding status and the pre/post implementation notes.

- **Technical support result:** EQIP is exposed (`COST_SHARE_DEFINITIONS.eqip`
  + `apply_grant` + `apply_eqip_preapproval`), reachable from `F-001`, and now
  enforces every published gate: approval-day ordering (no retroactive
  preapproval), practice allowlist, current-year conservation violations,
  practice-matching cost evidence, cumulative per-field acreage, parcel-scoped
  CRP conflict, the published band-midpoint lag (90 days), infrastructure
  service-factor scaling, and `get_programs` EQIP state readout.
- **Economic result:** the 50% share is derived from practice-scoped,
  state-persisted cost (never a caller-declared amount; `declaredCostCents`
  returns `CALLER_COST_REJECTED`); the settlement is once-only and reaches cash
  and NAV through `receivables` after 90 days. `allocateExtendedPrograms`
  remains a ranking helper only and is labelled `advisoryOnly: true`.

## Stage verdicts (section-3 stages)

Rows show the **current post-implementation state**; the original audit gaps are
recorded in each stage document and in `findings-and-fixes.md`.

| Stage | Result | Headline evidence |
|---|---|---|
| 1. Program identity | Enforced | `COST_SHARE_DEFINITIONS.eqip` publishes share 50, lag 90 (band midpoint), per-acre rate 3,800, conflict `crp`, and the practice allowlist `EQIP_PRACTICES` (EQ-01, EQ-07). |
| 2. Preapproval | Enforced | `apply_eqip_preapproval` refuses when practice work is already complete; claim compares the approval day to the earliest practice work order and refuses retroactive work (EQ-03). |
| 3. Conservation gate | Enforced | `conservationCompliantForEqip` checks the current crop year's conservation violation kinds (`crp_planting`, manure, irrigation, spray) (EQ-06). |
| 4. Stacking conflict | Enforced | Stacking conflict fires per claimed field parcel: `crp:<other-parcel>` no longer blocks, `crp:<field-parcel>` does (EQ-10). |
| 5. Payment and provenance | Enforced | Live lag 90, practice/account-scoped cost basis, infrastructure service-factor scaling, cumulative acreage cap, `CALLER_COST_REJECTED`/`PREAPPROVAL_REQUIRED` reachable, advisory allocation labelled, `get_programs` EQIP readout (EQ-02, EQ-04, EQ-05, EQ-09, EQ-11, EQ-12). |

## Report contents

- [stage-1-program-identity.md](stage-1-program-identity.md)
- [stage-2-preapproval.md](stage-2-preapproval.md)
- [stage-3-conservation-gate.md](stage-3-conservation-gate.md)
- [stage-4-stacking-conflict.md](stage-4-stacking-conflict.md)
- [stage-5-payment-and-provenance.md](stage-5-payment-and-provenance.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

## Method and evidence classes

Every material claim is labelled `source-verified` (read from the current tree),
`committed-artifact` (a test or reference file in the tree), `runtime-probed`
(none in this pass) or `historical` (prior audit context). Source-derived
arithmetic proves impossibility or agreement; it does not prove a dispatcher
path succeeds at runtime. Committed tests are dated evidence, not a runtime
result.

