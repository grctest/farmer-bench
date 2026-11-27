# Stage 7 — Repair and parts

**Verdict: Partially functional.** `repair_structure` is provider-visible, has a matching generated schema, clears `stormDamagePct` only at full condition, and posts cash/parts-labour once through `applyEffects`. Its cost is struck on the *damaged* resale basis while its gain is restored on an inflated full basis, so a single full repair mints NAV. The prompt-named `repairStructureToolEntries` is exported as `repairToolEntries`.

## Gate assessment

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass | Registered once, correct domain/phase/schema aliases (`structureId`/`structure_id`/`conditionGain`). |
| Reachable | Pass | No predicate; storm-broken barn can reach repair; cash gate returns INSUFFICIENT_CASH. |
| Executed | Pass | Dispatcher validation → normalization → handler; idempotency key prevents duplicate same-arg claims in a round. |
| Effective | Partial | Condition restored and damage cleared at 100%; cost/NAV arithmetic exploitable. |
| Observable + recoverable | Pass | STRUCTURE_AT_FULL_CONDITION, VALIDATION_ERROR, INSUFFICIENT_CASH, UNKNOWN_STRUCTURE specific and non-destructive. |
| Settled + durable | Pass | Single balanced ledger posting; state persists. |
| Repeatable + economical | Fail | Repeated repair cycles mint NAV (BMS-02); partial repair leaves damage field stale (BMS-12). |

## Evidence matrix

| Claim | Class | Source symbol (file:line) | Result |
|---|---|---|---|
| `repairStructureToolEntries` exposes barn/shed with matching provider-visible schema | source-verified | `tools/registry/machinery-repair.ts#repairToolEntries:29`, repair entry :297-395; `tools/registry.ts#exportToolSchemas:586` | Confirmed (symbol is named `repairToolEntries`, not `repairStructureToolEntries`) |
| Clears `stormDamagePct` only at full condition | source-verified | `tools/registry/machinery-repair.ts:361-368` | Confirmed — partial repair preserves the old value |
| Partial repairs reduce damage proportionally rather than free full reset | source-verified | `tools/registry/machinery-repair.ts:328-343,353-359` | **Fail economically** — cost uses current resale; see BMS-02. Field `stormDamagePct` is not reduced (BMS-12) |
| Parts and labour post to ledger once | source-verified | `tools/registry/machinery-repair.ts:370-387` (`applyEffects` post); dispatcher idempotency `runner/dispatcher.ts:775-793` | Confirmed |
| Storm-broken barn reaches repair; repair observable | source-verified | no `available` predicate on repair entry; `get_structure_status:228-245` | Confirmed |
| Second claim in same tick cannot mint condition or clear damage twice | source-verified | `runner/dispatcher.ts#idempotencyKey:775`; handler `gainApplied<=0 → STRUCTURE_AT_FULL_CONDITION` :333-339 | Confirmed for identical args/round; different args legitimately apply successive gains up to 100 |
| Repair cost is NAV-consistent with machine repair | source-verified | `tools/registry/machinery-repair.ts:340-343` vs `engine/machinery.ts#dealerRepairQuoteCents:186`, `#repairQuoteCents:181` | **Fail** — structures use damaged resale, machines use full-condition basis |

## Full trace

- **Public tool/action + exact schema.** `repair_structure` — domain `machinery`, action `repair_structure`, phase `M/A/E`, generated closed schema keyed `repair_structure` (`structureId`, `structure_id`, `conditionGain`) in `tools/input-schema-fallbacks.json`; provider view via `tools/registry.ts#toolViewFor:539` / `exportToolSchemas:586`; validation via broad domain schema `tools/registry.ts:411-427` and `runner/tool-validation.ts#validateToolArgs:39`.
- **Registration/availability predicate.** `repairToolEntries` spread once into `machineryToolEntries` (`tools/registry/machinery.ts:635`), then once into `TOOL_REGISTRY` (`tools/registry.ts:169`); uniqueness throw `:432-441`; `providerVisibleTools:520`.
- **Handler.** `tools/registry/machinery-repair.ts:306-393`: resolves structure by `structureId`/`structure_id`, validates `conditionGain>0`, caps repaired condition at 100, computes cost, posts ledger, returns OK.
- **Engine mutation.** `structures[index]` replaced with `condition`, `resaleValueCents = max(old, fullResaleValueCents * repairedCondition/100)`, `fullResaleValueCents`, and `stormDamagePct:0` only at `>=100` (`tools/registry/machinery-repair.ts:347-369`). Basis inference `:348-352` re-derives `full` as `resaleValueCents*100/condition` when absent.
- **Scheduler/Night caller.** Repair is synchronous (no work order, no downtime). Night wear `engine/finance/household-night.ts#structuresWearNight:13` can re-decay condition after repair.
- **Persisted state + invariants.** `StructureState` plus augmentation (`engine/storage-logistics.ts:12-28`); `assertStateInvariants` (`engine/state/invariants.ts:89`) checks ids/storage but does not bound `condition` vs `resaleValueCents` vs `fullResaleValueCents`.
- **Observation/alert.** `get_structure_status` reports `condition`, `resaleValueCents`, `stormDamagePct`, `enablingTool:'repair_structure'` (`tools/registry/infrastructure.ts:232-244`); `NOTICE_STRUCTURE_DAMAGE` message names repair but lacks structured enabling tool (BMS-10).
- **Ledger/NAV settlement.** One balanced post (`repairs` debit / `cash` credit) via `applyEffects` (`tools/registry/machinery-repair.ts:370-387`); NAV basis/write-down at `engine/scoring.ts:259-281`. Source arithmetic: a storm-damaged barn at condition 30 has `resale ≈ 1.07M`, `full ≈ 3.57M` (basis inferred from the opening 2.5M@70); one `conditionGain=70` costs ~750k¢ and restores resale to 3.57M — a ~1.75M¢ NAV mint versus a never-damaged barn (BMS-02).
- **Exact source symbols.** `tools/registry/machinery-repair.ts#repairToolEntries:29`, `#repair_structure:300`, `engine/scoring.ts#structureNavBasisCents:259`, `#structureWriteDownCents:268`, `engine/infrastructure-assets.ts#applyStructureWeatherDamage:343`, `runner/dispatcher.ts#idempotencyKey:775`.
- **Evidence class.** source-verified; the NAV-mint magnitude is source-derived arithmetic, not a runtime-probed cash result.

## Findings

- **BMS-02 (Critical)** — repair price on damaged basis mints NAV on full repair.
- **BMS-11 (Low)** — `sell_structure` sibling schema drift recorded here for the repair/sale pair; the repair schema itself is consistent.
- **BMS-12 (Low)** — `stormDamagePct` not reduced proportionally by partial repair and has no downstream consumer.
