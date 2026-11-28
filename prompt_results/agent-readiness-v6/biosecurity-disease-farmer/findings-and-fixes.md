# Findings and fixes — Biosecurity and reportable-disease farmer

Ranking: Critical (core-loop blocker, state corruption, harness crash, money mint); High (advertised capability dead, materially misleading, economically exploitable, major compliance gap); Medium (partial mechanic, hidden state, material agent friction); Low (localized schema/document/helper drift). Every finding cites exact source and gives a fix plus positive and negative regression scenarios. Status is re-derived from current source; `RESOLVED` items were recently fixed and are no longer open.

## BF-02 — [Medium] [OPEN] Unreported HPAI evasion fine is deferred to a later sale

**Current status (source-verified):** issueMovementCertificate returns allowed:true, standstill:false and an evasion flag for unreported avian HPAI movement (engine/livestock-movements.ts:244-279), but postEvasionFine is called only inside livestockSaleGate (engine/livestock-sale-gate.ts:452). If no sale follows, no fine is observable. source-verified.

**Fix (exact file/symbol):** In tools/livestock/registry-livestock-followups.ts movement handler call engine/livestock-sale-gate.ts#postEvasionFine immediately when permit.evasion is non-null; the once-only map already prevents double charge, and emit the AVIAN_EVASION notice at permit time.

- **Positive regression:** An unreported HPAI move posts a 25,000-cent fine and notice on the same tool call even if the herd is never sold.
- **Negative regression:** A reported, certified movement posts no fine.

## BF-03 — [Medium] [OPEN] Movement cap eviction can drop certificate history

**Current status (source-verified):** HERD_MOVEMENT_CAP=256 and appendHerdMovement keeps only the last 256 rows (engine/livestock-movements.ts:25,133); certificateForHerd reads from the capped list (:432), so eviction removes older certificate ids used by sale gates and contact-spread notices. source-verified.

**Fix (exact file/symbol):** In engine/livestock-movements.ts#appendHerdMovement retain an append-only certificate index, or reject with RECORD_CAP_EXCEEDED instead of evicting so gate identity survives the cap.

- **Positive regression:** After more than HERD_MOVEMENT_CAP movements the oldest certificate still resolves and the gate can block a quick resale.
- **Negative regression:** A herd with no movements returns a null certificate and a clean gate.

## BF-04 — [Low] [OPEN] Evasion and contact-spread notices use day-only ids

**Current status (source-verified):** tools/livestock/registry-livestock-followups.ts:295 and :315 build NOTICE-EVASION-SPREAD / NOTICE-EVASION ids from clock.yearIndex/day/herdId without a unique suffix, while other notices in the same file (:441,:566) use core/ids.ts#uniqueNoticeId. Two evasions on the same day for the same herd collide. source-verified.

**Fix (exact file/symbol):** Use engine/core uniqueNoticeId for EVASION_SPREAD and AVIAN_EVASION ids in tools/livestock/registry-livestock-followups.ts.

- **Positive regression:** Two same-day evasions from the same herd produce two distinct notice ids.
- **Negative regression:** A single evasion produces exactly one notice.

## Resolved since the prior v6 audit (source-verified)

These findings are recorded for continuity but are **not** open defects; each was verified fixed in current source and must not be carried forward.

### BF-01 — [High] [RESOLVED] Outlets processing inventory rather than live herd no longer bypass the standstill gate

**Evidence:** Historical finding claimed send_to_processing and sell_product booked receivables without livestockSaleGate. Current source calls the gate at tools/registry/markets.ts:1118 (send_to_processing), tools/livestock/registry-livestock-sales.ts:319 (product sale), tools/registry/animal-care.ts:1110 (cull), tools/livestock/registry-livestock.ts:2090 and tools/livestock/registry-livestock-depth.ts:259/468, each rejecting before mutation. source-verified.

**Resolution:** No fix needed; keep every outlet on the single livestockSaleGate authority in engine/livestock-sale-gate.ts.
