# Findings and fixes — Biosecurity and reportable-disease farmer

Ranking: Critical (core-loop blocker, state corruption, harness crash, money mint); High (advertised capability dead, materially misleading, economically exploitable, major compliance gap); Medium (partial mechanic, hidden state, material agent friction); Low (localized schema/doc/helper drift). Every finding below cites exact source and gives a fix plus positive and negative regression scenarios.

## BF-01 — [High] Outlets processing inventory rather than live herd may bypass the standstill gate

**Current status (source-verified):** process_livestock (tools/registry/animal-care.ts:1013+) calls livestockSaleGate at :1110, and cull_livestock at :899, but send_to_processing (tools/registry/markets.ts:1057-1075) books a receivable from species/headCount and sell_product (:654+) settles catalog inventory lots without invoking livestockSaleGate at entry. A quarantined herd can be converted to a lot by the gated process path, but no source proof confirms all outlets re-check live herd state.

**Fix (exact file/symbol):** In every livestock sale outlet (tools/registry/markets.ts#send_to_processing, #sell_product, tools/livestock/registry-livestock-sales.ts), resolve the source herd from lot provenance and call engine/livestock-sale-gate.ts#livestockSaleGate before removing inventory or booking cash; return the gate state on rejection.

- **Positive regression:** A quarantined herd cannot be converted to a sellable lot through process_livestock, send_to_processing or sell_product; each returns STANDSTILL_ACTIVE before mutation.
- **Negative regression:** A clean herd with completed withdrawal settles normally through all three outlets.

## BF-02 — [Medium] Unreported HPAI evasion permits the move at permit time and relies on a later sale gate for the fine

**Current status (source-verified):** issueMovementCertificate returns allowed:true, standstill:false and an evasion flag for unreported avian HPAI movement (livestock-movements.ts:244-279). The fine is posted only by postEvasionFine in the sale gate (livestock-sale-gate.ts:210-259). If no sale follows, no fine is observable.

**Fix (exact file/symbol):** In tools/livestock/registry-livestock-followups.ts movement handler, call engine/livestock-sale-gate.ts#postEvasionFine immediately when permit.evasion is non-null (the once-only map already prevents double charge) and emit the AVIAN_EVASION notice at permit time.

- **Positive regression:** An unreported HPAI move posts a 25,000-cent fine and notice on the same tool call even if the herd is never sold.
- **Negative regression:** A reported, certified movement posts no fine.

## BF-03 — [Medium] Movement cap eviction can drop certificate history needed for traceability

**Current status (source-verified):** appendHerdMovement and HERD_MOVEMENT_CAP exist (livestock-movements.ts), and certificateForHerd reads from the capped list; a capped eviction removes older certificate ids from the authority used by sale gates and contact-spread notices.

**Fix (exact file/symbol):** In engine/livestock-movements.ts#appendHerdMovement, retain an append-only certificate index (or reject with RECORD_CAP_EXCEEDED instead of evicting) so gate identity survives the cap.

- **Positive regression:** After more than HERD_MOVEMENT_CAP movements, the oldest certificate still resolves and the gate can block a quick resale.
- **Negative regression:** A herd with no movements returns a null certificate and a clean gate.

## BF-04 — [Low] Evasion and contact-spread notices use day-only ids

**Current status (source-verified):** registry-livestock-followups.ts:295, :315 build NOTICE-EVASION-* ids from clock.yearIndex/day/herdId without a unique suffix; two evasions on the same day for the same herd collide.

**Fix (exact file/symbol):** Use engine/notices.ts#uniqueNoticeId (as in manure-storage overflow) in tools/livestock/registry-livestock-followups.ts for EVASION_SPREAD and AVIAN_EVASION ids.

- **Positive regression:** Two same-day evasions from the same herd produce two distinct notice ids.
- **Negative regression:** A single evasion produces exactly one notice.

