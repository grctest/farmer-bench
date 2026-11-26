# Stage 4 — Dormant pruning and annual work (`grape`)

**Verdict: Partially functional.** Window, annual guard, payment and harvest penalty live; crew capacity bypassed.

## Evidence matrix

| Claim | Class | Source | Result |
|---|---|---|---|
| Dormant window 345–60 with wrap admission | S | `perennial-blocks.ts:46–47`, `#inWindow:201–203`, `pruneBlock:289` | pass |
| Once-per-year `lastPruneYearIndex` guard | S | `perennial-blocks.ts:292–294` | pass |
| `acres × 28,000¢` charged via `applyBlockWork` | S | `perennial-blocks.ts:295–314`, `:364–397` | pass |
| Unpruned ×0.85 reaches harvest quality | S | `perennial-blocks.ts:648`, consumed `:454` | pass |
| `perennial:prune:<field>` alert with enabling tool, severity high when >30 days late | S | `perennial-blocks.ts#perennialBlockAlerts:711–725`; `observe-views.ts:2794` | pass |
| Work consumes scheduled crew capacity | S | no scheduler caller in perennial code | fail P-07 |

## Trace

`prune_perennial_block` (order 148) → handler `registry/perennial-blocks.ts:108–125` echoes `expectedWindow`/`nextOpenDay` on both paths → `pruneBlock` → `applyBlockWork` posts one `labor`/`cash` pair and patches `lastPruneYearIndex`/`lastPruneDay` → no work order or `runNightDomainPasses` call (`labor-system.ts:627`) → care alert reaches `buildObservation` → ledger balanced, NAV unchanged → `invariants-extra.ts:382–399`. Rejections (`UNKNOWN_FIELD`, `NO_PERENNIAL_BLOCK`, `UNKNOWN_PRODUCT`, `PRECONDITION_FAILED`, `INSUFFICIENT_FUNDS`) preserve state; the next in-window day can retry.
