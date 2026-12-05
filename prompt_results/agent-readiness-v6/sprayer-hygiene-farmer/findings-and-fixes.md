# Findings and fixes — sprayer-hygiene farmer (36)

Severity per prompt §6. Prior IDs (H-36-1, H-36-2, M-36-3, L-36-5/7) historical only; statuses re-derived. Alias items L-36-5/L-36-7 fixed per prompt notes — not re-reported. Seed/ruleset/scenario: not re-probed. Horizon 365d. All source-verified.

## High

### L36-H1 — Pollinator coverage accepts invented or empty apiary ids (ex-H-36-1, still open)
- **Where:** `src/farmbench/engine/sprayer-hygiene.ts#notifyPollinators` (apiaryId unchecked, cost 0) + `#pollinatorNoticeActive` (matches fieldId only) + registry notify case (missing apiaryId ⇒ `''` accepted). Consumers: `crop-operations.ts:1002-1017` (bloom efficacy ×0.9 when uncovered), `bees.ts:1110` coordinated flag.
- **Fix:** validate apiaryId against real apiaries (`state.apiary` colony/site ids or accepted apiaryContracts for the field/season) in `notifyPollinators` ⇒ `UNKNOWN_APIARY` (state unchanged) when empty/unmatched; keep field+30d matching in `pollinatorNoticeActive` (notices then trustworthy). Optionally require the apiary to be sited on/near the field via existing seam placement.
- **Regression (+):** notify with a real apiary id sited for the farm → notice recorded, bloom spray that day keeps full efficacy, hive drift roll coordinated.
- **Regression (−):** notify with `apiaryId:"nonexistent"` or omitted → UNKNOWN_APIARY, no notice persisted, bloom spray takes the 0.9 factor.

### L36-H2 — Stored pesticide is paid for twice, never consumed, and purely punitive if recorded (ex-H-36-2, still open)
- **Where:** `sprayer-hygiene.ts#inventoryPesticide` (charges catalog per-L price 1850–4800c via `pay`, appends record; expiryYearIndex never wraps, expiryDay clamped ≤365) + `#storageEfficacyFactor` (1.0 when no records; quantity-weighted decay to 0.5 floor) + consumption in `crop-operations.ts#applySprayWorkOrderCore` (draws `state.inventory` lots only, never storage records).
- **Fix:** make storage the transfer: require matching inventory lots, decrement them by quantityL at inventory time, charge only the storage fee `PESTICIDE_STORAGE_CENTS_PER_L` (not full catalog price); at spray completion decrement storage records FIFO by consumed litres before falling back to lots; compute expiry as absolute ordinal (year+day wrap). Records with quantityL 0 drop out of the weighted factor.
- **Regression (+):** buy 100L via order_input → inventory 60L → storage 60L, lots 40L remain, storage fee posted once; spray 50L → storage record 10L left, factor from fresh record = 1.
- **Regression (−):** inventory quantity exceeding lot holdings → INSUFFICIENT_INVENTORY-style rejection, no cash posting, no record; expired-only stock → factor <1 disclosed in status alerts.

### L36-H3 — Severe-residue sale refusal is dead code; contaminated lots sell everywhere
- **Where:** `sprayer-hygiene.ts#sprayResidueRefusal/#RESIDUE_REFUSAL_THRESHOLD` — grep: zero callers in `src/` (definition only). Lat `compliance-trade.md:99` claims every outlet refuses via it. Only consumer of contamination today is future-spray efficacy (`#sprayEfficacyMultiplier`).
- **Fix:** call `sprayResidueRefusal` in the shared lot-outlet gate alongside `lotConsumptionBlock` (food-safety) so spot/contract/elevator/specialty/direct/donation/collateral outlets refuse above threshold or on uncleaned changeover, with enablingTool `manage_sprayer clean`; sub-threshold stays dockage via grade pricing.
- **Regression (+):** field contamination >0.1 (two override hits) → harvest lot refused at sell_spot with RESIDUE_REFUSAL; after cleanSprayer clears per-machine debits (byField recomputed), sale proceeds.
- **Regression (−):** contamination ≤0.1 → sale proceeds at grade-adjusted price as today.

### L36-H4 — Hard label gates are caller-forgeable via legal-context overrides
- **Where:** `src/farmbench/tools/work-order-planning.ts#sprayLegalContextWithBuffer` (503-526: caller numbers win over derived PHI/REI/plant-back/distance/buffer) feeding BLOCKING_LABEL_REASONS in `work-order-label-checks.ts#checkZoneSprayBlocks/#checkStandardSprayBlocks`. Contradicts its own comment and the `spray_field` description ("cannot waive an active state stamp").
- **Fix:** derived state values always win when defined; caller values used only as fallback when no stamp/neighbour exists, and echoed in `ignoredArgs` on the booking response. `bufferM` caller override likewise only when no label buffer exists (labels here always define bufferM for the five SKUs, so caller bufferM becomes always-ignored).
- **Regression (+):** active REI stamp (hoursSince = reiHours−elapsed) with caller `hoursSinceApplication:999` → booking still refused REI; response lists ignored arg.
- **Regression (−):** no stamps/neighbour on record → caller timing/distance values used as today, booking proceeds per labels.

## Medium

### L36-M1 — Changeover gate bypassed by omitting machineId; bound dirty machine never re-checked
- **Where:** `registry-work-orders.ts#createSprayWorkOrder:1779-1791` (gate on caller-named machine only) + `crop-operations.ts#applySprayWorkOrder:1268-1289` (residue written to booked??bound machine, contamination only on override flag). `sprayChangeoverRefusal` has no callers.
- **Fix:** re-check changeover at activation/completion with the bound machine: in `activateOperationWorkOrder` spray branch (or `bindRunnableCropWorkOrder`) refuse/queue with UNCLEANED_CHANGEOVER when bound machine residueMode incompatible and no override on effectData; at completion, if bound machine was dirty and booking had no override, roll `recordContamination` exactly as the override path. Record contamination **before** core efficacy in the wrapper (apply roll to a cloned state fed into core, or fold factor into core).
- **Regression (+):** dirty registered sprayer bound automatically → booking/activation refuses UNCLEANED_CHANGEOVER enabling manage_sprayer clean; after clean, same spray books and completes, residue = new product.
- **Regression (−):** clean/empty bound machine → spray proceeds unchanged; unregistered fleet → legacy no-op path unchanged.

### L36-M2 — Lifetime record caps permanently deadlock rinsate, notices and storage
- **Where:** `sprayer-hygiene.ts#disposeRinsate` (cap 24, no eviction), `#notifyPollinators` (cap 12, no eviction), `#inventoryPesticide` (cap 24, no eviction); contrast `#recordBoomSpill` slice(-24) eviction in same module.
- **Fix:** append with `.slice(-MAX_*)` eviction (keep same-day idempotency checks before eviction for rinsate); invariants already bound lengths.
- **Regression (+):** 25th rinsate disposal (new day/machine) → oldest evicted, new record posted, residue cleared.
- **Regression (−):** same-day replay still ALREADY_CONTAINED; collections never exceed caps under invariant check.

### L36-M3 — Booking violations persist when creation/activation later fails; retries duplicate fines
- **Where:** `registry-work-orders.ts#createSprayWorkOrder:2003-2060` (`applySprayLabelChecks` records violations into `flagged`, then creation/activation failures return states derived from `flagged`/`proposed.state`) + `compliance.ts#recordViolation` (no dedupe). Dispatcher commits non-OK handler states (only invariant failures roll back).
- **Fix:** compute label warnings without recording first; record violations only after the order is persisted (OK/QUEUED from maybeActivate), keyed to the order id; on failure return the original input `state`. Alternatively dedupe `recordViolation` by (kind, fieldId, day, sourceOrderId).
- **Regression (+):** successful booking with MAX_RATE cut → exactly one violation per reason, warnings echoed.
- **Regression (−):** booking that fails activation (NO_CAPABLE_EQUIPMENT) → violations list unchanged; retry after configuring machine → single violation set.

### L36-M4 — Spray completion consumes whole litres and silently ignores inventory shortfall
- **Where:** `crop-operations.ts#applySprayWorkOrderCore:838` (`quantityL = Math.round(rate×acres)`) and lot loop 842-870 (remaining>0 at loop end ignored; contrast fertilizer path throws TypeError at 782-786).
- **Fix:** consume in millilitres (scale 1000, round half-up per lot take) preserving fractional rates/zones; if remaining >0 after lots exhausted, throw/settle-failed via the crop-completion failure path (`settlementFailedReason` + notice) instead of applying full field effects for free.
- **Regression (+):** rate 0.75 L/ac × 10 ac → 7.5L consumed across lots (quantities/value split exact to mL rounding).
- **Regression (−):** second order completing after lots drained → settlement failure recorded, no efficacy/damage stamps, inventory/ledger unchanged for that order.

### L36-M5 — Per-machine contamination isolation leaks (ex-M-36-3 narrowed: written/consumed now, with defects)
- **Where:** `sprayer-hygiene.ts#contaminationFactor` (machine supplied but absent ⇒ falls back to byField debit from any machine, 353-355); `agronomy-spray-efficacy.ts#sprayEfficacyForField` (calls multiplier without machineId ⇒ byField); cleanSprayer recomputes byField as max remaining (correct), but read paths above reintroduce bleed. (Writing/consuming themselves verified: `recordContamination` override path with machineId; core efficacy with boundMachineId.)
- **Fix:** when machineId is supplied, use byMachine entry exclusively (missing ⇒ 0) if the machine is registered; `sprayEfficacyForField` passes the recent spray's bound/booked machineId. Keep byField for field-level historical debits only in no-machine reads.
- **Regression (+):** machine A dirty on field F, machine B clean sprays F → B's efficacy undebited; A's next pass debited.
- **Regression (−):** no-machine legacy reads unchanged (byField fallback only when machineId undefined).

## Low

### L36-L1 — Discoverability/taxonomy drift in spray refusals
- **Where:** UNCLEANED_CHANGEOVER booking payload lacks enablingTool (`registry-work-orders.ts:1785-1791`; engine `sprayChangeoverRefusal` carries `'manage_sprayer clean'` but is uncalled — see L36-M1); `field-work.ts` max-rate pre-check hard-rejects LABEL_RATE_EXCEEDED unconditionally while label-check taxonomy books MAX_RATE in standard mode (strict default-on makes them coincide in single mode — comment drift in `work-order-label-checks.ts:267-302`); expired-stock gate keys on lot id substring `'EXPIRED'` (`registry-work-orders.ts:1931-1933`); booking drift gate uses regional `dailyWeather` while completion geometry uses `fieldWeather` (verdicts can differ same day).
- **Fix:** include enablingTool in changeover refusal; gate the field-work max-rate pre-check on strict policy (or remove it and let the unified checker own taxonomy); stamp expiry on inventory lots at purchase (expiryDay field) instead of id substring; use fieldWeather in booking drift check.
- **Regression (+):** changeover refusal names manage_sprayer clean; over-rate in standard mode books with violation+damage pricing, in strict refuses.
- **Regression (−):** expired-stamped lot without EXPIRED in id still blocked; substring-only lot id no longer false-positives.

### L36-L2 — Illegal rinsate is never cheaper than legal; detection roll shared per day
- **Where:** `sprayer-hygiene.ts#disposeRinsate:721-735,757-771` (cost 1,500c charged both paths; bernoulli coordinate `'rinsate'` not machine-scoped).
- **Fix:** illegal path cost 0 when undetected (fine only when detected); scope detection coordinate with machineId (`rinsate:<machineId>`).
- **Regression (+):** undetected illegal disposal → 0c posted, record legal:false detected:false; detected → 25,000c fine posting.
- **Regression (−):** legal disposal unchanged 1,500c; two machines same day can draw independently.

## Resolved / historical

- **Ex-M-36-3 (per-machine contamination): partially resolved** — written on override completions (incl. bound machine) and consumed in core efficacy + cleanout clearing; residual defects L36-M1/M5 above.
- **Ex-H-36-1 → L36-H1, ex-H-36-2 → L36-H2:** still open (H2 mitigated only in that recording now charges catalog price instead of the old flat-free path; linkage/double-charge remains).
- **L-36-5/L-36-7 schema aliases:** fixed per prompt implementation notes; not re-reported (no alias gap re-derived; `legal` default and machineId aliases verified in handlers).
- No Critical found: no money mint in hygiene paths (all costs are cash-gated postings; storage recording charges rather than credits).
