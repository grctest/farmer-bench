# Findings and fixes — movement-certificate farmer (v4)

Statuses re-derived against current source on 2026-11-24. v1/v2/v3 findings were consulted; no finding was carried forward without re-verification. Seed-1 probes under `/tmp/opencode/v4-probe*.ts`. The 300-append paging probe was not re-executed in v4 (source-verified).

## Ranked findings

### MVC-4 — Critical — FIXED — duplicate notice ids no longer crash the tick

**Current evidence.** `src/farmbench/tools/livestock/registry-livestock-followups.ts:2` imports `uniqueNoticeId`; the standstill notice (`:338-339`) and depopulation notice (`:454-455`) both call it with the deterministic prefix plus `state.notices`. Seed-1 probe: two `manage_livestock action=report_disease pathogen=foot_and_mouth` calls on the same day both return OK, and the following `end_phase` returns OK (`DBLE_NOTICE_ENDPHASE OK`) — v3's `state contains duplicate notice IDs` throw is gone.
**Fix applied (v3 remediation, confirmed).** Deduplicate at notice creation.

### MVC-1 — High — still-open — certificate is a receipt, not a sale gate

**Evidence.** `issueMovementCertificate` (`src/farmbench/engine/livestock-movements.ts#issueMovementCertificate`) gates the *move* action and stamps a certificate id onto the transfer record. Whole-tree search finds `certificateId` only in the movement engine, followups, the `get_livestock_movements` read, the state type and the blank-id invariant — no sale, cull or processing handler reads it. Seed-1 probe: `movement {certificateId:"CERT-X"}` → OK with the certificate recorded, then `cull_livestock` on the same herd → OK (payout 233 c) with no certificate requirement.
**Exact fix.** Add `certificateForHerd(herd, ordinal)` and call it as a prerequisite in `sellLivestock`, `send_to_processing`, `sell_product` and `cull_livestock`, returning `CERTIFICATE_REQUIRED`; optionally pay a documented-movement premium.

### MVC-2 — High — still-open — standstill/quarantine bypassed on several exits

**Evidence.** `cull_livestock` checks only `saleGateForHerd` (`src/farmbench/tools/registry/animal-care.ts:627-636`); `send_to_processing` (`src/farmbench/tools/registry/markets.ts:1380-1454`), `sell_product` and `process_livestock` check quarantine but not `arrivalStandstill`. Only `sellLivestock` checks arrival. Seed-1 probe (second probe file) confirmed a fresh-herd `cull_livestock` OK while `auction` returned `STANDSTILL_BLOCK`.
**Exact fix.** One authoritative sale-gate helper (arrival + quarantine + withdrawal + certificate) called from all five sale paths, with per-path regression tests.

### MVC-3 — High — FIXED (residual) — movement args discoverable

**Current evidence.** A seed-1 `exportToolSchemas()` probe shows `manage_livestock`/`buy_livestock` now include `certificateId`, `toPremisesId`, `counterpartyId`, `unreported`, `standstillDays`, `pathogen`, `severity`, `indemnityRate`, `note`. The tool description (`src/farmbench/tools/livestock/livestock.ts:17`) explicitly lists `movement (certificateId, toPremisesId, counterpartyId, unreported)`, `report_disease (pathogen, standstillDays, severity)` and `depopulate (reason)`. Residual: the provider cheat sheet is still `manage_livestock: ['action', 'herd_id']` (`src/farmbench/providers/prompt.ts:143`), and there is no dedicated `log_herd_movement` tool.
**Exact fix (residual).** Extend `CORE_TOOL_ARGUMENTS.manage_livestock` in `providers/prompt.ts:143` and add a dedicated logging tool.

### MVC-5 — Medium — FIXED — indemnity rate engine-owned

**Current evidence.** `DEPOPULATION_INDEMNITY_RATE = 0.5` (`src/farmbench/engine/livestock-reportable.ts:43`) is used directly: `indemnityCents = Math.round(valueRemovedCents * DEPOPULATION_INDEMNITY_RATE)` (`:201`). The seed-1 probe `depopulate … indemnityRate:1` without an active reportable standstill returned `VALIDATION_ERROR {allowed:false, reason:"depopulation requires an active reportable-disease standstill"}`; the v3 100%-recovery mint is gone.
**Fix applied.** Both the rate and the precondition were closed after v3.

### MVC-6 — Medium — still-open — standstill/certificate state absent from observation

**Evidence.** `HerdCareObservation` (`src/farmbench/engine/observe.ts:313-323`) carries `withdrawalTicks`, `housingHeadroom` and disease flags but no `standstillDaysRemaining`, certificate ids, movement count or sale-block flag. `get_herd_status` exposes `standstill` via `standstillStatus(herd)` (`src/farmbench/tools/registry/foundation.ts:53,257`) — the reportable-disease standstill, not the arrival clock. No alert names `get_livestock_movements`.
**Exact fix.** Extend the observation projection with standstill/certificate/movement fields and an alert keyed on an active standstill or missing records.

### MVC-7 — Medium — still-open — natural outbreaks not notifiable

**Evidence.** `HERD_PATHOGENS = ['respiratory','enteric','mastitis','lameness']` (`src/farmbench/engine/livestock-disease.ts:8-16`, drawn at `:76-78`) is disjoint from `REPORTABLE_PATHOGENS` (`src/farmbench/engine/livestock-reportable.ts:16-29`); `orderStandstill` rejects non-reportable pathogens (`:49-70`). A Night outbreak cannot create a standstill.
**Exact fix.** Map at least one natural pathogen to a notifiable classification and let `reportDiseaseFollowup`/`depopulationPlan` accept the live `herd.disease.pathogen`.

### MVC-8 — Medium — still-open — unreported avian move evades standstill

**Evidence.** `issueMovementCertificate` intentionally permits the evasion at `src/farmbench/engine/livestock-movements.ts:117-185` (`unreported === true` under a high-path-AI standstill sets `evasion: {pathogen}` and an evasion note) with only a notice and violation record; no deterministic fine.
**Exact fix.** Block `unreported` for all standstills or post a deterministic fine in `movementFollowup` whenever `evasion !== null`, and expose `unreported` in the schema (now exposed, per MVC-3).

### MVC-9 — Low — still-open — dead duplicate cap constant

**Evidence.** `MOVEMENT_RECORD_CAP = 256` at `src/farmbench/engine/livestock-cohorts.ts:74` still has no callers; the live bound is `HERD_MOVEMENT_CAP` in `src/farmbench/engine/livestock-movements.ts#appendHerdMovement`. The 300-append/paging test was **source-verified, runtime not re-probed**.
**Exact fix.** Delete the dead constant or make it the single source of truth, and update `lat.md/nutrient-herd-detail#Cohort and animal limits`.

### MVC-10 — Medium — still-open (improved) — no clean-movement payoff

**Evidence.** `docs/reference/scripted-year-baseline.json`: seed 1 `profitCents: -478835, profitable: false`; seeds 2/3 positive. No certificate premium in `sellLivestockProduct` or movement NAV bucket. The v3 -5,634,594 c is no longer current.
**Exact fix (product/economics decision).** Add a priced clean-movement signal at sale/NAV and calibrate fixed costs/yields from external data before enforcing a movement-specific floor.

## Verified working (FIX-1)

Bounded append (`HERD_MOVEMENT_CAP`), paginated `get_livestock_movements`, certificate issuance on moves with standstill blocks, arrival standstill on `sell`, nightly clock decay, and `movementFollowup` chain-audit evidence remain live.

## v3 findings now closed by applied fixes

MVC-4 (duplicate notices), MVC-5 (indemnity rate + precondition), MVC-3 (schema/description, residual prompt cheat sheet) are verified closed or materially closed. MVC-1, MVC-2, MVC-6, MVC-7, MVC-8, MVC-9 and MVC-10 remain open; none regressed.
