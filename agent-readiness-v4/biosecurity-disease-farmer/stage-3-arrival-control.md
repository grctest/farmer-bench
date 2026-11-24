# Stage 3 — Arrival control (v4)

**Fixed (BIOS-3/BIOS-5).** `buy_livestock` appends a real `purchase` movement; `saleGateForHerd` now blocks a day-0 arrival with `STANDSTILL_BLOCK` and releases it after the window (`engine/livestock-cohorts.ts`, verified by `tests/unit/engine/v3-livestock-fixes.test.ts:301-325`). `issueMovementCertificate` refuses moves under standstill (`engine/livestock-movements.ts:140-184`), and `send_to_processing` is gated by the same logic (`tests/unit/tools/v3-crossfile-livestock.test.ts:120-136`). `certificateId`/`unreported` are provider-expressible (`tools/input-schema-fallbacks.ts:164-177`).

**Verdict.** The quick-resale cheat is closed; no residual arrival-control finding in v4. Source-verified, runtime not re-probed.
