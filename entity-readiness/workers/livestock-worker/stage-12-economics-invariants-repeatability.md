# Stage 12 — Economics, profit, invariants and repeatability

**Stage verdict: Not verifiable (source-only).** The mechanical chain repeats and settles, but no fixed-seed 365-day livestock-worker margin was measured and no dispatcher probe was run; the published whole-farm reference cannot establish entity profitability.

## Evidence matrix

| Claim | Source symbol (`file:line`) | Evidence class |
|---|---|---|
| 365-day / 4-phase horizon and canonical system order | `core/calendar.ts#DAYS_PER_CROP_YEAR`, `engine/tick.ts:26-43` | source-verified / committed-artifact |
| `runTick` advances clock, runs ordered systems, then asserts invariants | `tick.ts:80-106` | source-verified |
| Worker/duty/bedding state survives ticks: `assertStateInvariants` hub with standing-duty and care checks | `invariants.ts:89-111`; `invariants-extra.ts:1102-1138`; `invariants-livestock.ts` | source-verified |
| Wages post once via `pay_payroll`; late penalty posts incrementally; comp premium posts at pay | `labor-payroll.ts:24-169`; `finance/payroll-night.ts:97-158` | source-verified |
| NAV counts cash, herd value, condition deltas; **not** unpaid wages | `scoring.ts:448-506,1014-1029` | source-verified |
| Published reference result is whole-farm and seed-specific | `README.md:3-5`; `docs/reference/scripted-year-baseline.json` | committed-artifact |
| Worker skill/specialty/performance persist on seams across seasons in the same run | `worker-performance.ts:231-293`; `workforce.ts:105-116` | source-verified |
| No runtime probe, no `bun test`, no full check chain | audit method (this document) | not re-probed |

## Full trace

1. **Public tool/action + exact schema.** Full season uses `hire_worker`, `train_worker`, `manage_workforce`, `assign_task`, `husbandry_task`, `pay_payroll`, `verify_task`, `get_observation` — all catalogued in stages 1–11 with generated closed schemas.
2. **Registration / availability predicate.** All single-registered (`registry.ts:432-441`); phase gates enforced (`registry-types.ts:118-126`, `dispatcher.ts:1014-1035`).
3. **Handler.** Success/rejection branches documented per stage.
4. **Engine mutation.** Care ledger, welfare, worker seams, ledger, wages payable — all persisted.
5. **Scheduler / Night caller.** Canonical order scheduler → livestock → labor → finance (`tick.ts:26-43`); standing duties and performance roll in labor Night; late fines in finance Night; bedding health in livestock tick.
6. **Persisted state + invariants.** Every tick validated (`tick.ts:102-104`); no source-evidence of state corruption on guard paths; one ID-collision weakness (LW-12).
7. **Observation / alert.** As stage 11; unpaid wage liability not disclosed in NAV readouts (LW-05).
8. **Ledger / NAV settlement.** Cash settles correctly; NAV omits the wage liability; herd condition/welfare enters the `environmentalQualityBreakdown` bucket (`scoring.ts:311-443`).
9. **Gate result.** Exposed ✓, Reachable ✓, Executed ✓, Effective **partial**, Observable **partial**, Settled **partial** (LW-05), Repeatable ✓ mechanically / **not verifiable** economically.

## Economic statement

- **Technical support:** partially supported — a 365-day loop can be assembled from source-verified tools and mutations.
- **Economic viability:** **not verifiable**. No seed/ruleset/opening/horizon was exercised; no entity-specific wage-vs-welfare margin was computed. Generic reference profitability (`README.md:3`, seeds 1–3) is a whole-farm scripted driver result and must not be attributed to the livestock worker. No claim of runtime success is made.

## Findings attached to this stage

- **LW-04 (High)**, **LW-05 (High)**, **LW-07 (Medium)**, **LW-13 (Low)**.

Fix and regressions: `findings-and-fixes.md`.
