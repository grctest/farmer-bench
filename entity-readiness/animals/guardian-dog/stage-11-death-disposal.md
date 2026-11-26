# Stage 11 — Death, disposal and disease failure

A dead, injured or chronically ill dog does remove head and can carry real disposal cost, and no receivable can be minted for it; however the predation reduction does **not** recompute downward on death because it ignores `head` and `healthPct`, so protected enterprises do not face higher losses — and on the dog's own herd the reduction persists while a fresh walk stamp remains.

## Evidence matrix

| Gate | Result | Evidence class |
|---|---|---|
| Exposed | `manage_predation action=dispose`, `manage_livestock action=vet/dispose`, `recordTreatment` paths. | [S] |
| Reachable | Disposal requires registered predation seam + cash for method cost. | [S] |
| Executed | `advancePredationNight` and mortality reduce `head`, append death movement, lower health on injury. | [S] |
| Effective | Disposal method changes carcass/disease multipliers; **dog protection does not drop with death/illness**. | [S] |
| Observable + recoverable | `PREDATION_EVENT`, disposal overdue alerts with enabling tools. | [S] |
| Settled + durable | Disposal cost posts `veterinary` debit / `cash` credit; no receivable path. | [S] |
| Repeatable + economical | Repeatable; a dead dog still confers deterrence on its own herd for up to 30 days. | [S] |

## Full trace

- **Public tool / action + exact schema.** `manage_predation {action:'dispose', herdId, method:'render'|'compost'|'bury'}`; `chooseDisposalMethod`.
- **Registration / availability predicate.** `predationToolEntries`; requires `herd.predation !== undefined`.
- **Handler.** `chooseDisposalMethod` (`predation.ts:416-448`): method validation, cash check, `pay(...)`, `recordDisposalCareTask`, `disposalMethod` persisted.
- **Engine mutation.** `advancePredationNight` (`predation.ts:492-603`): kill → `appendHerdMovement(kind:'death')` + `head-1` (`:568-577`); injury → `healthPct-5` (`:578-583`); notice at `:589-599`. `uncollectedCarcassCount` (`:168-177`) drives `predationRisk` attractant (`:307-310`).
- **Scheduler / Night caller.** `labor-system.ts:600`; mortality in `livestock-tick.ts` daily.
- **Persisted state + invariants.** Death movement, head, health, disposal method. `assertPredationState` validates disposal method and event shapes (`invariants-livestock.ts:199-224`); no invariant links head>0 to an active guardian stamp.
- **Observation / alert.** `PREDATION_EVENT` notice; `predationAlerts` kill/injury alerts (`:678-697`).
- **Ledger / NAV settlement.** `pay` posts to `veterinary`/`cash`; death reduces `herd.valueCents` basis via NAV survival rescale. `livestockSaleGate` returns `DEADSTOCK_NOT_SALEABLE` for dead stock; no dog receivable.
- **Exact source symbols.** `predation.ts:168-177,416-448,492-603,264-315`; `species-husbandry.ts:349-370`; `care.ts:499-506`; `invariants-livestock.ts:180-224`; `livestock-sale-gate.ts:39-49,236`.
- **Evidence class.** [S]. Runtime not re-probed.

## Findings

GD-01 (no protected-herd recompute), GD-03 (dead dog still protects on own herd). See `findings-and-fixes.md`.
