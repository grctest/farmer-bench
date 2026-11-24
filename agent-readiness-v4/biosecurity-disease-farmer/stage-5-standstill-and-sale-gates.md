# Stage 5 — Standstill and sale gates (v4)

**Fixed (BIOS-3).** `saleGateForHerd` is now the unified gate: it returns `QUARANTINE_BLOCK` for a quarantined herd and `STANDSTILL_BLOCK` for a day-0 arrival (`engine/livestock-cohorts.ts`; `tests/unit/engine/v3-livestock-fixes.test.ts:301-325`). `send_to_processing`, `sell_product` and the processing-acceptance path apply quarantine/withdrawal gates; `manage_livestock action=movement` is blocked under standstill by `issueMovementCertificate` (`engine/livestock-movements.ts:140-184`).

**Still broken (BIOS-8, partial).** An `unreported: true` high-path-AI move still commits with an `AVIAN_EVASION` notice and now also seeds a standstill on contacted premises (`tools/livestock/registry-livestock-followups.ts:222-260`), but there is no deterministic fine. **Fix:** post a bounded fine on `permit.evasion !== null`. Source-verified, runtime not re-probed.
