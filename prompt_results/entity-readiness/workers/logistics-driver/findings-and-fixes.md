# Findings and fixes — Logistics driver (renewed analysis, 2026-11-30 current-source trace)

Scope: only Logistics driver. Re-derived from current `src/` by direct symbol/caller reads; claims are `source-verified` unless marked `committed-artifact`. No live model provider, `bun test`, or full suite was run, and dispatcher success is **not runtime-probed**. 1 prior finding(s) resolved since the prior audit; 6 finding(s) remain open.

## Open findings

### LG-06 — High — High — No fixed-seed 365-day public-dispatcher run authorized; full-season support and entity profitability not runtime-probed.

`source-only; no runtime evidence`

**Fix (exact file/symbol):** obtain operator authorization for a minimal fixed-seed public-dispatcher probe; record seed/ruleset/opening/horizon.
**Positive regression:** seeded run reaches terminal state with intact invariants.
**Negative regression:** guard paths fail with specific codes and no harness fault.

### LG-03 — Medium — Medium — Night −12 now applies to ordinary day workers: at Night `orderHours` forced to 0, so the `orderHours===0` gate no longer blocks a hand who worked. Still skipped for overtime, injured and night-exposed hands.

`labor-system.ts:876-893,1020-1030`; `labor.ts:136-141,289`

**Fix (exact file/symbol):** if unconditional recovery is desired, apply `NIGHT_FATIGUE_RECOVERY_POINTS` to all surviving employed hands and charge night-work exposure separately.
**Positive regression:** an 11 h non-overtime hand sheds 12 at Night.
**Negative regression:** an injured or night-exposed hand is not returned to availability by the −12 rule.

### LG-04 — Medium — Medium — Night settles wages to `labour.wagesPayableCents` only; cash debits through `pay_payroll`. `payrollPenaltyCents`/`workersCompPremiumCents` quoted, not posted; injury comp claims are now posted at Night.

`labor-system.ts:1053-1078,1100-1226`; `tools/registry/labor-payroll.ts`

**Fix (exact file/symbol):** document the two-phase settlement and comp-claim posting.
**Positive regression:** one `pay_payroll` call moves payable to cash exactly once.
**Negative regression:** a second call with zero payable posts no cash change.

### LG-01 — Low — Low — `logistics` band 1700–3000¢ enforced from `context.catalog.labour.wage_bands` keyed by `ROLE_WAGE_BAND[logistics]='logistics'`; without catalog the fallback is only `0 < wage <= 10000`.

`tools/registry/labor.ts:431-469`; `labour-management.ts:139-145`; `labour.json:20-22`

**Fix (exact file/symbol):** make the catalogue mandatory in dispatcher context or fail closed with `CATALOG_REQUIRED`.
**Positive regression:** `logistics` at 3000¢ with catalog → OK; 3001¢ → `WAGE_OUT_OF_BAND`.
**Negative regression:** without catalog, 3200¢ must be refused.

### LG-05 — Low — Low — `src/farmbench/engine/labor-management.ts` (American spelling) does not exist; British `labour-management.ts` is the single live hiring authority.

`labour-management.ts:139-145`

**Fix (exact file/symbol):** update doc citations to the British-spelling module; annotate legacy citation as drift.
**Positive regression:** `labour-management.ts` exports the hire functions.
**Negative regression:** no American-spelling module resolves.

### LG-SEAM — Low — Low — Specialty/comp/authority state persists on `state.workerSeams[].specialty` (`setSpecialty` at `workforce.ts:930-950`), not on `WorkerState` as prompt wording implies.

`workforce.ts:247-249,930-950`; `labor.ts:55-104`

**Fix (exact file/symbol):** correct doc/prompt wording to cite `workerSeams.specialty`; do not fabricate a `WorkerState.specialty` field.
**Positive regression:** specialty assignment writes the seam.
**Negative regression:** no `specialty` key on raw `WorkerState`.

## Resolved since the prior audit

| Prior ID / item | Prior claim | Current resolution (exact symbol) | Evidence |
|---|---|---|---|
| Per-role wage bands / overtime / Night recovery / standing | previously reported | `ROLE_WAGE_BAND` (`labour-management.ts:139-145`), `orderHours=0` at Night (`labor-system.ts:876-893`), `MAX_SPEND_AUTHORITY_CENTS` (`workforce.ts:839`), `regulatorStandingView` (`reputation.ts:434`) | source-verified |

## Finding inventory

| ID | Severity | Status |
|---|---|---|
| LG-01 | Low | OPEN — Low — `logistics` band 1700–3000¢ enforced from `context.catalog.labour.wage_bands` keyed  |
| LG-03 | Medium | OPEN — Medium — Night −12 now applies to ordinary day workers: at Night `orderHours` forced to 0, |
| LG-04 | Medium | OPEN — Medium — Night settles wages to `labour.wagesPayableCents` only; cash debits through `pay_ |
| LG-05 | Low | OPEN — Low — `src/farmbench/engine/labor-management.ts` (American spelling) does not exist; Briti |
| LG-06 | High | OPEN — High — No fixed-seed 365-day public-dispatcher run authorized; full-season support and ent |
| LG-SEAM | Low | OPEN — Low — Specialty/comp/authority state persists on `state.workerSeams[].specialty` (`setSpec |

Verdict: **Partially functional**. Technical support is source-verified; economic viability is not runtime-established because no fixed-seed dispatcher run was authorized.

