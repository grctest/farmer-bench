# Findings and fixes — Livestock worker (re-verified 2026-11-28)

All material claims are `source-verified` against current `src/` at HEAD `b170effb` unless a row says otherwise. No runtime probe (no operator authorization); seed/ruleset/opening/horizon are not applicable and dispatcher success is **not runtime-probed**.

| ID | Severity | Status | Evidence class | Finding | Source evidence |
|---|---|---|---|---|---|
| LW-06 | High | open | source-only | No fixed-seed 365-day public-dispatcher run authorized; full-season technical support and entity profitability not runtime-probed. | `source-only; no runtime evidence` |
| LW-03 | Medium | partially-fixed | source-verified | Night −12 now applies to ordinary day workers: at Night `orderHours` forced to 0, so the `orderHours===0` gate no longer blocks a hand who worked. Still skipped for overtime (`cycle.overtimeHours>0`), injured hands and outstanding `nightWorkExposure`. | `labor-system.ts:876-893,1020-1030`; `labor.ts:136-141,289` |
| LW-04 | Medium | open | source-verified | Night settles wages to `labour.wagesPayableCents` only; cash debits through `pay_payroll`. `payrollPenaltyCents`/`workersCompPremiumCents` quoted in `extendedSystems.labourManagement`, not posted; injury comp claims are now posted at Night. | `labor-system.ts:1053-1078,1100-1226`; `tools/registry/labor-payroll.ts` |
| LW-01 | Low | open | source-verified | `livestock` band 1600–2800¢ enforced from `context.catalog.labour.wage_bands` keyed by `ROLE_WAGE_BAND[livestock]='livestock'`; without catalog the fallback is only `0 < wage <= 10000`. | `tools/registry/labor.ts:431-469`; `labour-management.ts:139-145`; `labour.json:14-17` |
| LW-02 | Low | open | source-verified | Specialty/comp/authority state persists on `state.workerSeams[].specialty` (`setSpecialty` at `workforce.ts:930-950`), not on `WorkerState` as prompt wording implies; `WorkerState` carries role/skill/wage/fatigue/hire stamps only. | `workforce.ts:247-249,930-950`; `labor.ts:55-104` |
| LW-05 | Low | open | source-verified (documentation drift) | `src/farmbench/engine/labor-management.ts` (American spelling) does not exist; the single live hiring authority is `labour-management.ts` (British spelling) plus tool handlers. | `labour-management.ts:139-145` |

## Fix proposals and regression scenarios

- **LW-06** — obtain operator authorization for a minimal fixed-seed public-dispatcher probe; record seed/ruleset/opening/horizon. Positive: seeded run reaches terminal state with intact invariants. Negative: guard paths fail with specific codes and no harness fault.
- **LW-03** — if unconditional recovery is desired, apply `NIGHT_FATIGUE_RECOVERY_POINTS` to all surviving employed hands and charge night-work exposure separately. Positive: an 11 h non-overtime hand sheds 12 at Night. Negative: an injured or night-exposed hand is not returned to availability by the −12 rule.
- **LW-04** — document the two-phase settlement and comp-claim posting. Positive: one `pay_payroll` call moves payable to cash exactly once. Negative: a second call with zero payable posts no cash change.
- **LW-01** — make the labour catalogue mandatory in dispatcher context or fail closed with `CATALOG_REQUIRED` when bands absent. Positive: `livestock` at 2800¢ with catalog → OK; 2801¢ → `WAGE_OUT_OF_BAND`. Negative: without catalog, 3200¢ must be refused.
- **LW-02** — correct doc/prompt wording to cite `workerSeams.specialty`; do not fabricate a `WorkerState.specialty` field. Positive: specialty assignment writes the seam and a mapped care operation binds. Negative: no `specialty` key written onto raw `WorkerState`.
- **LW-05** — update doc citations to the British-spelling module; annotate the legacy citation as drift. Positive: `labour-management.ts` exports `hireWorker`/`hireMarketCandidate`/`trainWorker`. Negative: no American-spelling module resolves.

## Resolved / now-fixed (verified against current source)

| Prior claim | Resolution | Evidence |
|---|---|---|
| Stale-bedding welfare was notice-only | **Fixed**: `care.ts` writes real state (`daysSinceBedding`, `herdIsNeglected`, `beddingStalenessPenaltyPerDay`) | `care.ts:219,274,326,337` — source-verified |
| Health-sensitive care not specialty-gated | **Fixed**: `SPECIALTY_FOR_CARE_TASK` gates vaccinate/deworm/foot_trim/vet/inspect/shear to stockperson | `workforce.ts:104-119` — source-verified |
| Night recovery skipped for any booked day hours | **Fixed**: at Night `orderHours` forced to 0; still conditional on overtime/injury/night-work | `labor-system.ts:876-878,1020-1030` — source-verified |
| Union-of-all-bands wage bug | **Fixed**: per-role `ROLE_WAGE_BAND[livestock]='livestock'` when catalog present | `labour-management.ts:139-145` — source-verified |
