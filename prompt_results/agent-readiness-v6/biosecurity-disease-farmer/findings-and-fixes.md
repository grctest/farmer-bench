# Findings and fixes — Biosecurity and reportable-disease farmer

Ranking: Critical (core-loop blocker, state corruption, harness crash, money mint); High (advertised capability dead, materially misleading, economically exploitable, major compliance gap); Medium (partial mechanic, hidden state, material agent friction); Low (localized schema/document/helper drift). Every open finding carries an exact file/symbol fix plus a positive and negative regression scenario.

Status re-derived from current source on 2026-11-29. RESOLVED items no longer reproduce and are not carried forward. Source-first re-run against current src/ and lat.md/ on 2026-11-29. Labels: **source-verified** (current code read this session), **committed-artifact** (dated committed doc/reference, not proof of today's runtime), **historical** (prior folder text, status never inherited), **runtime-probed** (none: no dispatcher probe, bun test, check chain, or live model was authorized). Source-derived arithmetic can establish an impossibility but cannot prove a dispatcher path succeeds.

## Open findings

| ID | Sev | Stage(s) | Current-source finding | Source path / symbol | Fix | Positive regression | Negative regression |
|---|---|---|---|---|---|---|---|
| BF-02 | Medium | 3,5 | issueMovementCertificate persists evasionMarker and the permit handler posts a violation plus notices, but postEvasionFine runs only inside livestockSaleGate; with no later sale no deterministic fine is observable. | engine/livestock-movements.ts#issueMovementCertificate (:272); tools/livestock/registry-livestock-followups.ts#invoke (:262-324); engine/livestock-sale-gate.ts#postEvasionFine (:492 only caller) | Call postEvasionFine in registry-livestock-followups.ts#invoke immediately when permit.evasion is non-null; the once-only map prevents double charge; emit AVIAN_EVASION at permit time. | An unreported HPAI move posts the 25,000-cent fine and notice on the same call even with no later sale. | A reported, certified movement posts no fine. |
| BF-04 | Low | 3 | NOTICE-EVASION-SPREAD and NOTICE-EVASION ids are built from year/day/herdId with no unique suffix while other notices use core/ids.ts#uniqueNoticeId; two same-day evasions for one herd collide. | tools/livestock/registry-livestock-followups.ts:295 and :315; contrast :441/:566 and core/ids.ts#uniqueNoticeId | Use core/ids.ts#uniqueNoticeId for EVASION_SPREAD and AVIAN_EVASION ids in registry-livestock-followups.ts. | Two same-day evasions from one herd produce two distinct notice ids. | A single evasion produces exactly one notice. |

## Now resolved since the prior v6 audit (source-verified, not open)

| ID | Prior sev | Current-source observation | Evidence class |
|---|---|---|---|
| BF-01 | High | livestockSaleGate is called before mutation in markets.ts, registry-livestock-sales.ts, animal-care.ts, registry-livestock.ts and registry-livestock-depth.ts; each echoes gate.evasionFinePosted. | source-verified |
| BF-03 | Medium | appendHerdMovement now retains earliestPurchase.certificateId in purchaseOnFile after the 256-row ring evicts the purchase row, certificateForHerd consults purchaseOnFile, and issueMovementCertificate persists evasionMarker independently of the capped list. | source-verified |

Continuity: each resolved item was re-read this session and removed from the open set rather than silently dropped.
