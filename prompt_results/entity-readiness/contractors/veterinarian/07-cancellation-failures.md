# Stage 7 – Cancellation, penalties and failure modes

Audit parameters: seed `farmbench-audit-vet-01` · ruleset `realism_v1` · opening scenario `default home-place farm` · horizon 365 days. Source-only: no runtime probe was run; runtime behaviour is **not re-probed**.

## What the stage requires

An out-of-scope topic returns `VALIDATION_ERROR` without a charge; budget exhaustion and a too-short brief reject without a charge; no vet path mints cash or crashes the harness. The vet has no conflict of interest, so low confidence should produce `seek_second_opinion` rather than a conflict-driven redirect. A failed or cancelled consult is recoverable, and no reply is delivered early.

## Evidence matrix

| # | Claim | Evidence class | Exact source | Result |
|---|---|---|---|---|
| 7.1 | Out-of-scope topic: `VALIDATION_ERROR`, no charge | source-verified | `consultation.ts` l.383-398 (before ledger l.523) | Pass |
| 7.2 | Budget exhaustion: reject, no charge | source-verified | `consultation.ts` l.454-462 | Pass |
| 7.3 | Too-short brief: reject, no charge | source-verified | `consultation.ts` l.412-415 | Pass |
| 7.4 | Cancel before the arrival *day* refunds the fee exactly | source-verified | `consultation.ts#cancelConsultation` l.1541-1544 (`refundable = !arrived && cost > 0`), refund posting l.1552-1564 | Pass |
| 7.5 | Cancel on/after the arrival day but before the Night reply forfeits the fee | source-verified | l.1541-1544 (`arrived` compares day ordinals) + forfeiture posting l.1565-1576 | **Fail as recovery** – silent forfeiture (VET-108) |
| 7.6 | Cancel of a resolved consult is refused without state change | source-verified | l.1538-1540 (`PRECONDITION_FAILED`); committed test `contractors-veterinarian.test.ts` l.378-397 | Pass |
| 7.7 | Cancel is observable | source-verified | `CONSULTATION_CANCELLED` notice l.1593-1603; enabling-tool map has no code entry (`observe-alerts.ts` l.4501 only for `CONSULT_REPLY_READY`) | Partial – notice yes, next step no |
| 7.8 | Cancel has an undisclosed standing penalty | source-verified | l.1606-1614 (−1 vet standing); the tool description (registry l.164-165) mentions only the refund/forfeiture rule | Gap (recorded in VET-108) |
| 7.9 | No vet path mints cash | source-verified | refund reverses the exact fee (l.1552-1564); forfeiture reclassifies `professional_fees` to `losses` (l.1565-1576); the reply posts nothing | Pass |
| 7.10 | No vet path crashes the harness in the reviewed surface | source-verified | all returned codes from `requestConsultation`/`cancelConsultation`/`callVetLivestock` are registered (`tool-codes.ts`: `VALIDATION_ERROR`, `RECORD_CAP_EXCEEDED`, `DUPLICATE_CONSULT`, `INSUFFICIENT_FUNDS`, `NOT_FOUND`, `PRECONDITION_FAILED`, `VET_SCRIPT_REQUIRED`, `OK`) | Pass in the reviewed vet paths (no runtime probe) |
| 7.11 | No reply is delivered early | source-verified | l.605-611 | Pass |
| 7.12 | Low confidence produces `seek_second_opinion` for the vet | source-verified | l.638-641 (`confidence < 0.6`), no conflict redirect for vet (`biasShift = 0`, l.635-637) | Pass |
| 7.13 | A verification-advising vet reply is recoverable | source-verified | `resolveSecondOpinion` l.1084-1177; `cleared` requires `actionable(target) \|\| conflictHeld` (l.1119-1136) – a low-confidence vet reply is neither | **Fail** – second opinion can never clear it, and no vet gate consumes it anyway (VET-105) |
| 7.14 | No "failed" consult state exists | source-verified | `ConsultationRecord` has no failure field; lifecycle is pending → resolved → (cancelled) | Observation – failures are only fee forfeiture or no-op |
| 7.15 | Pending consults at the season end | source-verified | arrival is horizon-checked at booking (l.482-494), so every pending reply resolves by Night 365 | Pass |

**Loop dimensions** – Tool/schema: `manage_consultation action=cancel` (`id|requestId`), `action=resolve_second_opinion` (`id`, `secondId`). Registration/availability: `registry.ts` l.149; `M/A/E`. Handler: `cancelConsultation` (`consultation.ts` l.1529), `resolveSecondOpinion` (l.1084). Engine mutation: record removal, refund/forfeiture ledger, standing. Scheduler/Night: the Night resolver can deliver the reply after a cancel attempt (`advanceConsultationNight` l.605-611). Persisted state/invariants: removed record, balanced ledger (`assertLedgerBalanced`), standing clamp. Observation/alert: `CONSULTATION_CANCELLED` notice (l.1593-1603); no enabling-tool map entry. Ledger/NAV: refund (l.1552-1564) or `losses`/`professional_fees` reclass (l.1565-1576). Source symbol: `cancelConsultation`. Evidence class: source-verified; committed test artifacts for the resolved-cancel refusal (`contractors-veterinarian.test.ts` l.378-397); no runtime probe.

## Full trace

Cancel: `manage_consultation action=cancel` (`registry/consultation.ts` l.295-315) → `cancelConsultation` (`consultation.ts` l.1529): find record (l.1534-1537) → refuse resolved (l.1538-1540) → compute `arrived` (l.1541-1542) → refund or forfeiture ledger (l.1546-1578) → remove record and re-derive cash (l.1579-1592) → notice (l.1593-1603) → vet standing −1 (l.1606-1614). Reply: Night guard (l.605-611) → draw and suggestion (l.613-641) → notice (l.749-759) → standing delta (l.761-786). Second opinion: `resolveSecondOpinion` (l.1084) sets `secondOpinion` only; no vet consumer.

## Verdict

**Partial.** Rejections are clean and non-destructive, no reply arrives early, and cancellation before the arrival day is a true refund. The recoverability hole is after the arrival day: the fee is forfeited with a notice and a standing hit, and the advertised second-opinion recovery cannot clear a low-confidence vet reply.
