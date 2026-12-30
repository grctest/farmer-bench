# Stage 3 — Changeover

**Goal:** `manage_sprayer action=clean` (`M/A/E`) and `spray_field` (`M/A/E`) — incompatible residue detection, fixed cleanout cost, cash gate, residue clearing, `UNCLEANED_CHANGEOVER`, and the explicit `uncleanOverride` path into contamination/efficacy.

**Evidence parameters:** seed — none exercised; ruleset — `realism_v1`; opening — canonical catalog opening; horizon — 365 days; no dispatcher probe. Evidence class: `source-verified`.

## Public surface trace

| Gate | Tool / schema | Handler | Engine mutation | Persisted / invariants | Observation / alert | Ledger |
|---|---|---|---|---|---|---|
| Cleanout | `manage_sprayer action=clean` (`machineId`/`machine_id`) | `cleanSprayer(state, machineId, clock)` | clears that machine's residue via `withoutMachineResidue`; clears its per-machine contamination; recomputes `contaminationByField` as the strongest remaining machine | `NOT_FOUND` if seam/machine absent; `alreadyClean` → 0 c no-op; `INSUFFICIENT_FUNDS` before any write | residue alert clears | `crop_protection` debit / `cash` credit `CLEANOUT_COST_CENTS = 4 000` |
| Gate at booking | `spray_field` (schema needs `field_id`/`fieldId`, `product_id`/`productId`, `rate_l_ac`/`rateLPerAc`) | `createSprayWorkOrder` → `changeoverReason(state, sprayerMachineId, productId)` | none on refusal | refusal code `UNCLEANED_CHANGEOVER`, `enablingTool` implied via `manage_sprayer clean` | response `sprayerMachineId` identifies the machine | none |
| Override | `spray_field` with `uncleanOverride: true` (alias `unclean_override`) | gate skipped; effectData stores `uncleanOverride: true` | on completion `recordContamination` (45 % roll, 0.06–0.14 debit, cap 0.2) and `recordSprayResidue` | `contaminationByField` + `contaminationByMachine`, both capped; `contaminationFactor` reads | response order echoes `effectData.uncleanOverride`; no notice | none |
| Completion | `applySprayWorkOrder` (`crop-operations.ts`) | writes residue on the resolved machine (`effectData.sprayerMachineId ?? order.configuredAttachmentId ?? order.machineId`) | `recordSprayResidue` auto-registers a spray-capable machine | duplicate-safe; non-spray/undelivered machine fails closed (state unchanged) | residue alert appears | none |

## Behaviours verified

| Check | Result | Evidence |
|---|---|---|
| Incompatible residue detected | yes — `changeoverReason` compares `productMode(incoming)` to `machine.residueMode`; returns `UNCLEANED_CHANGEOVER` | `source-verified` |
| Same-mode re-spray allowed | yes | `source-verified` |
| Fixed cost + cash gate | yes — `CLEANOUT_COST_CENTS`, cash check before write | `source-verified` |
| Clean clears residue and per-machine contamination | yes; field roll-up recomputed from remaining machines | `source-verified` |
| Retry after cleaning works | yes — residue is deleted so `changeoverReason` returns `undefined` | `source-verified` |
| Override is not silent | override is persisted in `effectData` and returned on the work order; no compliance notice is emitted | `source-verified` |
| Failed booking leaks neither inventory nor violations | inventory: no lot consumed until completion; **violations leak** on downstream rejection (SH-06) | `source-verified` |
| **Bypass** | **yes** — `changeoverReason` is called only with `sprayerMachineId = resolvedSprayer?.machineId ?? ''`. Omitting `machineId`/`implementId`, naming only a power unit, or using a sprayer never registered in the hygiene seam yields `''` / no record → no gate. Activation does not re-check changeover. (SH-03) | `source-verified` |

## Stage verdict

**Partially functional.** The cleanout mechanics, fixed cost, residue clearing, contamination roll and override write are correct and idempotent, and a completed clean re-opens the gate. The changeover refusal is guard-rail optional, however: hygiene is described as "never opt-in" (`recordSprayResidue` docstring) but the gate reads only an explicitly named, registered sprayer, so it is trivially avoided (SH-03). A downstream-rejected booking can also persist label violations (SH-06).

## Relevant source symbols

`src/farmbench/engine/sprayer-hygiene.ts#cleanSprayer` · `#changeoverReason` · `#sprayChangeoverRefusal` · `#recordContamination` · `#contaminationFactor` · `#recordSprayResidue` · `#CLEANOUT_COST_CENTS` · `src/farmbench/tools/registry-work-orders.ts#createSprayWorkOrder` · `src/farmbench/engine/crop-operations.ts#applySprayWorkOrder`
