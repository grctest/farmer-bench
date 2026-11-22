# Findings and fixes — Movement-Certificate Farmer

Severity-ranked findings from this fresh v3 audit, derived from current code and seed-1 probes. This is a NEW scenario (prompt 74, no v1/v2 folder), so every finding is NEW except the cross-persona profitability residual (MVC-10, still-open). Statuses are relative to the current implementation; no line number was trusted from another audit.

## MVC-4 — Critical — NEW — Duplicate standstill notice ids crash the next tick

**Evidence (seed 1).** Two `manage_livestock action=report_disease pathogen=foot_and_mouth` calls on the same day both returned OK; the next `end_phase` threw `TypeError: state contains duplicate notice IDs` (repeated on three attempts).

**Cause.** `src/farmbench/tools/livestock/registry-livestock-followups.ts#reportDiseaseFollowup:335` builds `NOTICE-STANDSTILL-${herd.id}-${yearIndex}-${day}` deterministically; the depopulation notice near `:448` uses the same shape. `uniqueNoticeId` exists at `src/farmbench/core/ids.ts:116` but is not used here.

**Fix.** Use `uniqueNoticeId(state, 'NOTICE-STANDSTILL')` / `uniqueNoticeId(state, 'NOTICE-DEPOP')` for both notices, and add a regression test that reports/depopulates twice in one day then ends the phase without throwing.

## MVC-1 — High — NEW — Certificate is a ledger receipt, not a sale gate

**Evidence (seed 1 + code).** `manage_livestock action=movement certificateId=CERT-ALPHA` recorded the certificate and `get_livestock_movements` showed `certificates: ["CERT-ALPHA"]`, but the same herd settled cash via `cull_livestock` with zero certificates on file. A whole-tree search finds `certificateId` only in `livestock-movements.ts`, `registry-livestock-followups.ts`, the `get_livestock_movements` read (`foundation.ts:176`), the state type (`herd-care-state.ts:49`) and the blank-id invariant (`invariants-livestock.ts:151`). **No sale, cull or processing handler reads it.**

**Cause.** `issueMovementCertificate` (`src/farmbench/engine/livestock-movements.ts:136-234`) gates only the movement action; it was never wired to settlement. The design doc says certificates block *moves* under standstill (`lat.md/livestock-systems#Movement, processing, and reportables`), not that sales require them — but the persona's edge ("certificates unblock sales") is therefore unimplemented.

**Fix.** Add `certificateForHerd(herd, ordinal)` in `livestock-movements.ts` and call it as a precondition in `sellLivestock` (`registry-livestock.ts:1250`), `send_to_processing` (`markets.ts:1398`), `sell_product` (`registry-livestock-sales.ts:362`) and `cull_livestock` (`animal-care.ts:627`), returning `CERTIFICATE_REQUIRED` when absent; optionally pay a small documented-movement premium.

## MVC-2 — High — NEW — `cull_livestock` bypasses quarantine and arrival; three exits bypass arrival

**Evidence (seed 1).** Day-0 purchased H-002: `manage_livestock action=sell` -> `STANDSTILL_BLOCK (daysRemaining: 6)`, `cull_livestock headCount=2` -> **OK** (49,292c). Under a `high_path_ai` standstill on H-001: `movement` -> `STANDSTILL_BLOCK`, `send_to_processing` -> `QUARANTINE_BLOCK`, `cull_livestock headCount=2` -> **OK** (254c).

**Cause.** `cull_livestock` calls only `saleGateForHerd` (withdrawal) at `src/farmbench/tools/registry/animal-care.ts:627-635`; `saleGateForHerd` (`livestock-cohorts.ts:1165-1283`) is withdrawal-only and never reads `herd.disease`. `send_to_processing` (`markets.ts:1398-1426`), `sell_product` (`registry-livestock-sales.ts:362-390`) and `process_livestock` (`animal-care.ts:835-842`) check `herdQuarantined` but not `arrivalStandstill`; only `sellLivestock` checks arrival (`registry-livestock.ts:1250`).

**Fix.** Add `QUARANTINE_BLOCK` and `STANDSTILL_BLOCK` to a single authoritative sale-gate helper using `herdQuarantined` and `arrivalStandstill`, and call it from all five sale paths; add per-path regression tests.

## MVC-3 — High — NEW — Movement paperwork arguments are not discoverable or expressible

**Evidence.** `exportToolSchemas()` for `manage_livestock` omits `certificateId`, `toPremisesId`, `counterpartyId`, `unreported`, `standstillDays`, `pathogen`, `severity`, `note` and `indemnityRate` (seed-1 schema probe); `src/farmbench/tools/input-schema-fallbacks.json#tools.manage_livestock` lists only the generic key set; `src/farmbench/providers/prompt.ts:128` lists `manage_livestock: ['action','herd_id']`; the `manage_livestock` description (`src/farmbench/tools/livestock/livestock.ts:16-18`) never names movement, certificate, standstill or depopulation actions. `invokeTool` accepts these keys (proved by probes), but a native caller cannot know them.

**Fix.** Add the keys to `TOOL_ARG_KEYS_BY_NAME['manage_livestock']` in `src/farmbench/tools/input-schema-fallbacks.ts`, regenerate the JSON, extend `CORE_TOOL_ARGUMENTS.manage_livestock` in `providers/prompt.ts:128`, and enumerate the actions in the tool description. Add a dedicated `log_herd_movement` tool to separate logging from permissioning.

## MVC-5 — Medium — NEW — Caller-controlled indemnity rate mints full herd value

**Evidence (seed 1).** `depopulate headCount=5 reason=test indemnityRate=1` -> `valueRemovedCents: 4000, indemnityCents: 4000` (100% recovery).

**Cause.** `DepopulationInput.indemnityRate` (`src/farmbench/engine/livestock-reportable.ts:125`) is forwarded by `depopulateFollowup` and used as `Math.max(0, Math.min(1, input.indemnityRate ?? 0.5))` at `:173`; the published `DEPOPULATION_INDEMNITY_RATE = 0.5` (`:32`) is not used inside `depopulationPlan`.

**Fix.** Remove the argument and compute `indemnityCents = valueRemovedCents * DEPOPULATION_INDEMNITY_RATE`, optionally capped by a state-backed indemnity pool. (Adjacent disease-response seam, recorded because it prices the same standstill the mover must respect.)

## MVC-6 — Medium — NEW — Standstill clocks and certificates absent from observation

**Evidence (code).** `HerdCareObservation` (`src/farmbench/engine/observe.ts:255-266`) exposes `withdrawalTicks`, `housingHeadroom` and `disease.quarantined` (`:823`) but no `standstillDaysRemaining`, certificate ids, movement count or sale-block flag. The only disease alert names `get_herd_status` and "treat" (`:1840`); no alert names `get_livestock_movements`. Both read tools are provider-visible (seed-1 `providerVisibleTools()`), so the data is reachable but not advertised.

**Fix.** Extend `HerdCareObservation` with standstill/certificate/movement fields and add an alert naming `get_herd_status` and `get_livestock_movements` when a standstill is active or records are missing.

## MVC-7 — Medium — NEW — Natural outbreaks are not notifiable

**Evidence (code).** `HERD_PATHOGENS = ['respiratory','enteric','mastitis','lameness']` (`src/farmbench/engine/livestock-disease.ts:8`, drawn at `:76-78`) is disjoint from `REPORTABLE_PATHOGENS` (`src/farmbench/engine/livestock-reportable.ts:15-24`); `orderStandstill` rejects non-reportable pathogens (`:62-70`). A real Night outbreak cannot create a standstill a mover must respect.

**Fix.** Map at least one natural pathogen to a notifiable classification, let `reportDiseaseFollowup` accept the live `herd.disease.pathogen`, and let `depopulationPlan` use that classification.

## MVC-8 — Medium — NEW — Unreported high-path-AI movement evades its own standstill cheaply

**Evidence (seed 1).** `report_disease high_path_ai` on the layer herd, then `movement head=1 unreported=true certificateId=EV-1 toPremisesId=PREM-H-002` -> **OK**, `evasion: true`. Only `AVIAN_EVASION` notice plus a violation record were added (`registry-livestock-followups.ts:195-262`); no deterministic fine.

**Cause.** `issueMovementCertificate` intentionally allows the T7 evasion at `src/farmbench/engine/livestock-movements.ts:143-178`.

**Fix.** Block `unreported` for all standstills, or post a deterministic fine in `movementFollowup` whenever `permit.evasion !== null`, and expose `unreported` in the schema (MVC-3).

## MVC-9 — Low — NEW — Dead duplicate movement cap constant

**Evidence (code).** `MOVEMENT_RECORD_CAP = 256` at `src/farmbench/engine/livestock-cohorts.ts:71` has no callers; the live bound is `HERD_MOVEMENT_CAP = 256` at `src/farmbench/engine/livestock-movements.ts:23` used by `appendHerdMovement:78`. `lat.md/nutrient-herd-detail#Cohort and animal limits` links the dead constant.

**Fix.** Delete the dead constant or make it the single source of truth used by both append and observation, and update the `lat.md` link.

## MVC-10 — Medium — still-open — No clean-movement payoff; seed 1 loses ~$56k

**Evidence.** `docs/reference/scripted-year-baseline.json`: seed 1 `-5,634,594` cents, seed 2 `-5,100,325`, seed 3 `-4,928,778`; `lat.md/agent-readiness#Final remediation pass` lists profitability floors and fixed-cost/yield calibration as external-data items. No certificate premium in `sellLivestockProduct` or NAV bucket in `computeDetailedNav`.

**Fix (product/economics decision).** Add a priced clean-movement signal at sale/NAV, calibrate fixed costs and yields so a documented season clears a positive floor, and publish a movement-persona 365-day reference after MVC-1/2/4/5 close.

## FIX-1 — FIXED (verified) — Mechanics that already work

- `appendHerdMovement` validates input, stamps origin/destination/certificate/animal ids and bounds history to 256 records (`src/farmbench/engine/livestock-movements.ts:39-80`); 300 appends left 256 (ids 45..300).
- `movementPage`/`get_livestock_movements` paginate correctly (`livestock-movements.ts:237-256`, `foundation.ts:425-448`); seed-1 `limit/cursor` probe returned distinct pages and correct `nextCursor`/`total`.
- `issueMovementCertificate` issues a real certificate id and refuses moves under standstill and over-head quantities (`livestock-movements.ts:136-234`); seed-1 `CERT-ALPHA` recorded and `STANDSTILL_BLOCK` enforced.
- `arrivalStandstill` reads real purchase history and blocks day-0 resale on `manage_livestock action=sell` (`src/farmbench/engine/livestock-husbandry.ts#arrivalStandstill:856`, `registry-livestock.ts:1250`); seed-1 `daysRemaining: 6`.
- Standstill clock decays on Night (`src/farmbench/engine/livestock-disease.ts:39-49`); seed-1 30 -> 28 over two days.
- `send_to_processing` and `sell_product` quarantine gates are functional (`markets.ts:1398`, `registry-livestock-sales.ts:362`); seed-1 `QUARANTINE_BLOCK`.
- `movementFollowup` records chain-audit evidence with the certificate id (`registry-livestock-followups.ts:263-273`); `get_chain_audit` returned the livestock-herd rows.

## Verification summary

| Probe (seed 1, public dispatcher) | Result |
|---|---|
| `get_livestock_movements {}` fresh / after `buy_livestock sheep head=20` | 0 movements -> `MV-H-002-1` purchase record |
| `manage_livestock action=movement certificateId=CERT-ALPHA` | OK; `certificates: ["CERT-ALPHA"]`, transfer record with `premisesId: PREM-DEST` |
| `get_livestock_movements limit=1 cursor=0/1/2/3` | Pages `1,2,3,[]`; `nextCursor 1,2,null,null`; `total 3` |
| 300 engine-level `appendHerdMovement` calls | 256 retained, ids 45..300 |
| `manage_livestock action=sell` on day-0 arrival | `STANDSTILL_BLOCK`, `daysRemaining: 6` |
| `cull_livestock` on day-0 arrival / under `high_path_ai` standstill | OK both times (49,292c / 254c) — bypass |
| `report_disease foot_and_mouth` then `movement` | `STANDSTILL_BLOCK` |
| `report_disease high_path_ai` then `send_to_processing` | `QUARANTINE_BLOCK` |
| Standstill clock after two day advances | 30 -> 28 days remaining |
| `movement ... unreported: true` under avian standstill | OK, `evasion: true`, notice + violation only |
| `report_disease` twice same day + `end_phase` | `state contains duplicate notice IDs` throw |
| `depopulate indemnityRate=1` | 4,000c indemnity on 4,000c removed |
| `exportToolSchemas()` for `manage_livestock` | `certificateId`/`pathogen`/`unreported`/`standstillDays` ABSENT |
| `providerVisibleTools()` | `get_livestock_movements`, `get_herd_status`, `manage_livestock`, `get_chain_audit` all YES |
| Seed-1 365-day reference | -5,634,594 cents, `outcome: completed` |
