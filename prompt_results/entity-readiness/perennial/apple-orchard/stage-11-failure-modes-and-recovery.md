# Stage 11 — Failure modes and recovery — Apple orchard block

Verdict: **Fully functional (source-verified)**. Entity: `apple`.

| Mode | Current implementation (exact symbol) | Evidence |
|---|---|---|
| Non-empty field | `FIELD_OCCUPIED` before any ledger post (`engine/perennial-blocks.ts:233-242`). | source-verified |
| Insufficient cash | `INSUFFICIENT_FUNDS` before mutation (`:244-246`). | source-verified |
| Out-of-window / repeated work | `PRECONDITION_FAILED` for prune/thin windows and once-per-year guards (`:309-314,354-359`). | source-verified |
| NOT_BEARING / low grade | `NOT_BEARING` before lot mint; low grade reduces value ×0.65 rather than rejecting (`:477,502-509`). | source-verified |
| Lien-blocked sale | `SALE_REQUIRES_LIEN_RELEASE`; lot and cash unchanged (`:586-589`). | source-verified |
| Stale structure | `removeBlock` filters exact `PERENNIAL-<fieldId>` (`:694-696`). | source-verified |
| Caller-forged score | Registry rejects non-finite/<0/>1 (`:407-418`); engine clamps persist (`:453`) — P-01/P-02 fixed. | source-verified |
| Rollback | All rejections return original `state`; no posting before validation. | source-verified |

Findings: none open. Anchors: `perennial-blocks.ts#establishBlock`, `#pruneBlock`, `#thinFruit`, `#harvestBlock`, `#sellPerennialFruitLot`, `#removeBlock`.

Persona: seed `audit-batch-044`, ruleset `standard`, standard opening, 365-day horizon + replay (analytical). **runtime-probed: none**.
