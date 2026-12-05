# 74 — Verification

Runtime: **NOT re-probed** (no tests/lint/typecheck/scripts/providers; no shell). Claims source-verified unless labelled committed-artifact/historical. MV-01 is source-derived arithmetic (257 rows is a deterministic consequence of the two cited bounds); whether the dispatcher converts the invariant `TypeError` into a tool error or a harness fault was not probed.

## §1 lat list
57 files directly under `lat.md/` enumerated by glob (full list in prompt 73 verification.md, identical workspace snapshot; `agent-readiness.md`, `code-quality-improvements.md`, `navigation.md`, `remediation-state.md` named in §1 are absent here). Read: livestock-systems, livestock, compliance-trade, nutrient-herd-detail, tool-plumbing, events-markets (focused sections); grep-read finance/scoring/tool-catalog/enterprise-economics. `lat_locate` attempted (4 queries, no matches) → direct reads per prompt fallback. `README.md`/`CHANGELOG.md` read.

## Trace performed
Registry (`tools/registry.ts:584-764`) → schemas (`input-schema-fallbacks.ts` COMMON/V3 keys incl. `certificateId/toPremisesId/unreported`) → `normalizeToolArgKeys` → `manageLivestock` layered dispatch (`registry-livestock.ts:229-379`: inspect/processor_queue/trim shortcuts, then handler table → followups → husbandry → depth) → `issueMovementCertificate`/`appendHerdMovement` → Night (`advanceHerdDisease` night-only via `livestock-tick.ts:1090-1121`; tick auto-appended birth/death movements) → observation (`get_herd_status`, `get_livestock_movements`, herd projection) → ledger (evasion fine only) / NAV (no direct movement value; sale proceeds per prompt 73) → invariants (`assertLivestock` movement bounds/uniqueness).

## Symbol/caller checks
`appendHerdMovement` (followups, depth auction/processor, sales buy/sell, animal-care cull/process, tick births/deaths, predation — all internal, no public `id` forging path), `HERD_MOVEMENT_CAP` (single authority; `MOVEMENT_RECORD_CAP` re-export confirmed), `movementPage` (foundation read only), `issueMovementCertificate` (movementFollowup only), `certificateForHerd` (sale gate only), `arrivalStandstill` (gate, movement issuance, observation), `orderStandstill` (reportDiseaseFollowup only), `standstillStatus` (status followup, herd status), `REPORTABLE_STANDSTILL_DAYS=30`, `livestockSaleGate` callers (prompt 73 stage 4 table), `recordChainAudit` (premises/movement/minerals/deficiencies followups + foundation tool), `chainAuditReport` (foundation read, verificationFieldsFor, conduct, community), `evaluateVerificationCheck` (scheduler verify tools only).
Prompt post-remediation notes re-checked: cap split resolved (confirmed); `IGNORED_MOVEMENT_CLEAR_FLAGS` single list in `livestock-movements.ts:82-91` (confirmed); rollover-earliest-row concern — **not** refuted for the invariant bound (MV-01).

## Not verified (needs runtime authorization)
Whether a 257-row herd faults at tool-apply, next tick, or is caught by the dispatcher; provider-schema acceptance of movement aliases at call time; any 365-day persona completion/profit claim.
