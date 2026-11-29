# Findings and fixes — Logistics driver (re-verified 2026-11-28)

All material claims are `source-verified` against current `src/` at HEAD `b170effb` unless a row says otherwise. No runtime probe (no operator authorization); seed/ruleset/opening/horizon are not applicable and dispatcher success is **not runtime-probed**. Hired-haul economics are kept separate from CONTRACTOR hauling.

| ID | Severity | Status | Evidence class | Finding | Source evidence |
|---|---|---|---|---|---|
| LG-06 | High | open | source-only | No fixed-seed 365-day public-dispatcher run authorized; full-season support and entity profitability not runtime-probed. | `source-only; no runtime evidence` |
| LG-03 | Medium | partially-fixed | source-verified | Night −12 now applies to ordinary day workers: at Night `orderHours` forced to 0, so the `orderHours===0` gate no longer blocks a hand who worked. Still skipped for overtime, injured and night-exposed hands. | `labor-system.ts:876-893,1020-1030`; `labor.ts:136-141,289` |
| LG-04 | Medium | open | source-verified | Night settles wages to `labour.wagesPayableCents` only; cash debits through `pay_payroll`. `payrollPenaltyCents`/`workersCompPremiumCents` quoted, not posted; injury comp claims are now posted at Night. | `labor-system.ts:1053-1078,1100-1226`; `tools/registry/labor-payroll.ts` |
| LG-01 | Low | open | source-verified | `logistics` band 1700–3000¢ enforced from `context.catalog.labour.wage_bands` keyed by `ROLE_WAGE_BAND[logistics]='logistics'`; without catalog the fallback is only `0 < wage <= 10000`. | `tools/registry/labor.ts:431-469`; `labour-management.ts:139-145`; `labour.json:20-22` |
| LG-SEAM | Low | open | source-verified | Specialty/comp/authority state persists on `state.workerSeams[].specialty` (`setSpecialty` at `workforce.ts:930-950`), not on `WorkerState` as prompt wording implies. | `workforce.ts:247-249,930-950`; `labor.ts:55-104` |
| LG-05 | Low | open | source-verified (documentation drift) | `src/farmbench/engine/labor-management.ts` (American spelling) does not exist; British `labour-management.ts` is the single live hiring authority. | `labour-management.ts:139-145` |

## Fix proposals and regression scenarios

- **LG-06** — obtain operator authorization for a minimal fixed-seed public-dispatcher probe; record seed/ruleset/opening/horizon. Positive: seeded run reaches terminal state with intact invariants. Negative: guard paths fail with specific codes and no harness fault.
- **LG-03** — if unconditional recovery is desired, apply `NIGHT_FATIGUE_RECOVERY_POINTS` to all surviving employed hands and charge night-work exposure separately. Positive: an 11 h non-overtime hand sheds 12 at Night. Negative: an injured or night-exposed hand is not returned to availability by the −12 rule.
- **LG-04** — document the two-phase settlement and comp-claim posting. Positive: one `pay_payroll` call moves payable to cash exactly once. Negative: a second call with zero payable posts no cash change.
- **LG-01** — make the catalogue mandatory in dispatcher context or fail closed with `CATALOG_REQUIRED`. Positive: `logistics` at 3000¢ with catalog → OK; 3001¢ → `WAGE_OUT_OF_BAND`. Negative: without catalog, 3200¢ must be refused.
- **LG-SEAM** — correct doc/prompt wording to cite `workerSeams.specialty`; do not fabricate a `WorkerState.specialty` field. Positive: specialty assignment writes the seam. Negative: no `specialty` key on raw `WorkerState`.
- **LG-05** — update doc citations to the British-spelling module; annotate legacy citation as drift. Positive: `labour-management.ts` exports the hire functions. Negative: no American-spelling module resolves.

## Resolved / now-fixed (verified against current source)

| Prior claim | Resolution | Evidence |
|---|---|---|
| Elevator queue not exposed to the driver | **Fixed**: unified farm+NPC queue and idle cost consumed by a public logistics tool | `elevator.ts`, `tools/registry/logistics.ts` — source-verified |
| Haul compliance only displayed | **Fixed**: `haulComplianceVerdict`/`haulLoadGate` and `axleLimitLb` return specific `GVW_BREACH`, `AXLE_FROST_LIMIT`, `PAYLOAD_EXCEEDED`, `SPRING_FROST_AXLE_LIMIT` codes | `scheduler/index.ts:403-496`, `crop-haul.ts:59-124`, `calibrated-livestock.ts:500` — source-verified |
| Night recovery skipped for any booked day hours | **Fixed**: at Night `orderHours` forced to 0; still conditional on overtime/injury/night-work | `labor-system.ts:876-878,1020-1030` — source-verified |
| Per-diem suspected hidden cost | **Verified absent**: no per-diem ledger line exists; matches prompt expectation | source-wide search — source-verified |
