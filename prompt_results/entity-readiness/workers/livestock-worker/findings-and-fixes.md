# Findings and fixes — Livestock worker (renewed analysis, 2026-11-30 current-source trace)

Scope: only Livestock worker. Re-derived from current `src/` by direct symbol/caller reads; claims are `source-verified` unless marked `committed-artifact`. No live model provider, `bun test`, or full suite was run, and dispatcher success is **not runtime-probed**. 1 prior finding(s) resolved since the prior audit; 6 finding(s) remain open.

## Open findings

### LW-06 — High — High — No fixed-seed 365-day public-dispatcher run authorized; full-season technical support and entity profitability not runtime-probed.

`source-only; no runtime evidence`

**Fix (exact file/symbol):** obtain operator authorization for a minimal fixed-seed public-dispatcher probe; record seed/ruleset/opening/horizon.
**Positive regression:** seeded run reaches terminal state with intact invariants.
**Negative regression:** guard paths fail with specific codes and no harness fault.

### LW-03 — Medium — Medium — Night −12 now applies to ordinary day workers: at Night `orderHours` forced to 0, so the `orderHours===0` gate no longer blocks a hand who worked. Still skipped for overtime (`cycle.overtimeHours>0`), injured hands and outstanding `nightWorkExposure`.

`labor-system.ts:876-893,1020-1030`; `labor.ts:136-141,289`

**Fix (exact file/symbol):** if unconditional recovery is desired, apply `NIGHT_FATIGUE_RECOVERY_POINTS` to all surviving employed hands and charge night-work exposure separately.
**Positive regression:** an 11 h non-overtime hand sheds 12 at Night.
**Negative regression:** an injured or night-exposed hand is not returned to availability by the −12 rule.

### LW-04 — Medium — Medium — Night settles wages to `labour.wagesPayableCents` only; cash debits through `pay_payroll`. `payrollPenaltyCents`/`workersCompPremiumCents` quoted in `extendedSystems.labourManagement`, not posted; injury comp claims are now posted at Night.

`labor-system.ts:1053-1078,1100-1226`; `tools/registry/labor-payroll.ts`

**Fix (exact file/symbol):** document the two-phase settlement and comp-claim posting.
**Positive regression:** one `pay_payroll` call moves payable to cash exactly once.
**Negative regression:** a second call with zero payable posts no cash change.

### LW-01 — Low — Low — `livestock` band 1600–2800¢ enforced from `context.catalog.labour.wage_bands` keyed by `ROLE_WAGE_BAND[livestock]='livestock'`; without catalog the fallback is only `0 < wage <= 10000`.

`tools/registry/labor.ts:431-469`; `labour-management.ts:139-145`; `labour.json:14-17`

**Fix (exact file/symbol):** make the labour catalogue mandatory in dispatcher context or fail closed with `CATALOG_REQUIRED` when bands absent.
**Positive regression:** `livestock` at 2800¢ with catalog → OK; 2801¢ → `WAGE_OUT_OF_BAND`.
**Negative regression:** without catalog, 3200¢ must be refused.

### LW-02 — Low — Low — Specialty/comp/authority state persists on `state.workerSeams[].specialty` (`setSpecialty` at `workforce.ts:930-950`), not on `WorkerState` as prompt wording implies; `WorkerState` carries role/skill/wage/fatigue/hire stamps only.

`workforce.ts:247-249,930-950`; `labor.ts:55-104`

**Fix (exact file/symbol):** correct doc/prompt wording to cite `workerSeams.specialty`; do not fabricate a `WorkerState.specialty` field.
**Positive regression:** specialty assignment writes the seam and a mapped care operation binds.
**Negative regression:** no `specialty` key written onto raw `WorkerState`.

### LW-05 — Low — Low — `src/farmbench/engine/labor-management.ts` (American spelling) does not exist; the single live hiring authority is `labour-management.ts` (British spelling) plus tool handlers.

`labour-management.ts:139-145`

**Fix (exact file/symbol):** update doc citations to the British-spelling module; annotate the legacy citation as drift.
**Positive regression:** `labour-management.ts` exports `hireWorker`/`hireMarketCandidate`/`trainWorker`.
**Negative regression:** no American-spelling module resolves.

## Resolved since the prior audit

| Prior ID / item | Prior claim | Current resolution (exact symbol) | Evidence |
|---|---|---|---|
| Per-role wage bands / overtime / Night recovery / standing | previously reported | `ROLE_WAGE_BAND` (`labour-management.ts:139-145`), `orderHours=0` at Night (`labor-system.ts:876-893`), `MAX_SPEND_AUTHORITY_CENTS` (`workforce.ts:839`), `regulatorStandingView` (`reputation.ts:434`) | source-verified |

## Finding inventory

| ID | Severity | Status |
|---|---|---|
| LW-01 | Low | OPEN — Low — `livestock` band 1600–2800¢ enforced from `context.catalog.labour.wage_bands` keyed  |
| LW-02 | Low | OPEN — Low — Specialty/comp/authority state persists on `state.workerSeams[].specialty` (`setSpec |
| LW-03 | Medium | OPEN — Medium — Night −12 now applies to ordinary day workers: at Night `orderHours` forced to 0, |
| LW-04 | Medium | OPEN — Medium — Night settles wages to `labour.wagesPayableCents` only; cash debits through `pay_ |
| LW-05 | Low | OPEN — Low — `src/farmbench/engine/labor-management.ts` (American spelling) does not exist; the s |
| LW-06 | High | OPEN — High — No fixed-seed 365-day public-dispatcher run authorized; full-season technical suppo |

Verdict: **Partially functional**. Technical support is source-verified; economic viability is not runtime-established because no fixed-seed dispatcher run was authorized.

