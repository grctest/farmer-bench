# Stage 1 — Booking

**Verdict:** Partially functional. Fees, lags, accuracy and per-specialist caps are live and caller-fee/reply forgery is rejected, but the documented `request_consultation` name is only a `findTool` alias, not in the provider-visible schema set (F111-02).

## Evidence matrix

| Claim | Current symbol / source | Evidence class | Status |
|---|---|---|---|
| Consultation tools | `src/farmbench/tools/registry/consultation.ts#consultationToolEntries:34` | source-verified | pass |
| Catalog fee/lag/accuracy | `src/farmbench/engine/consultation.ts#requestConsultation:295,389-407` | source-verified | pass |
| Brief graded, reply day set | `consultation.ts:421-440` (`briefQuality`, arrival/expiry) | source-verified | pass |
| Per-specialist caps | `consultation.ts:377-388` (`MAX_CONSULTATIONS`, `MAX_CONSULTS_PER_SPECIALIST`) | source-verified | pass |
| Alias schema parity | `consultation.ts#CONSULTATION_TOOL_ALIASES:29` used only by `registry.ts#findTool:676`, absent from `#exportToolSchemas:807` | source-verified | **F111-02** |

## Complete trace

- **Exposed:** one `manage_consultation` entry provider-visible; `request_consultation` alias resolves only in `findTool`.
- **Reachable:** requires cash, a real question/topic within specialist scope and a free cap slot.
- **Executed:** fee from catalog (vet standing multiplier), brief quality bounded ≤ accuracy, ledger posts once.
- **Effective:** reply scheduled within horizon; outside-horizon arrival rejected (`consultation.ts:408-419`).
- **Observable/recoverable:** status discloses fees, lags, accuracy, bias and caps; enabling tools named.
- **Settled/durable:** request record persists with expiry.
- **Repeatable/economical:** caps prevent free omniscience; second season re-books.
- **Finding link:** F111-02.

## Renewal (current source)

Renewed 2026-11-30: F111-02 open — `request_consultation` alias not provider-visible. Current symbols: `resolveSecondOpinion`, `CONSULTATION_TOOL_ALIASES`, `exportToolSchemas`, `contractReviewBlock`. Historical stage analysis above is retained.
