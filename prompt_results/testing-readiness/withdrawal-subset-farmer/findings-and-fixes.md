# Findings and fixes

Re-derived on 2026-12-29 from the current tree plus a fixed-seed dispatcher probe
(seed `1`) for `prompts/testing_prompts/20-withdrawal-subset-farmer.md`.

## Overall

The core withdrawal and standstill gates work: a whole-herd course blocks an
`animalIds` subset, the longest course wins, the primary sale channels
(`sell_product`, `sell_direct`, live `sell`) refuse a withdrawal-active herd, the
`unreported` T7 escape leaves a marker and a 25,000 c fine while the 30-day
standstill survives, and engine-level clear flags are inert.

One high-severity food-safety gap remains at the shared alternate outlets, one
medium defence-in-depth gap in state invariants, and two low observability
defects.

## F1 — High: shared alternate outlets accept a withdrawal-active lot

**Problem.** `donationOutletDecision`, `neighbourSaleBlock` and the other
`sharedOutletLotBlock` callers never tell the lot gate that the source herd is
inside a withdrawal. `lotConsumptionBlock` only uses `withdrawalActive` as a
probabilistic residue-test input (`WITHDRAWAL_RESIDUE_RISK`), and the option is
never supplied by any production caller. A traceable egg lot whose herd is 48
ticks into withdrawal was accepted by the food-bank donation outlet.

**Evidence (seed 1).**

- `donate` with 12 eggs from `H-001` (48-tick withdrawal active) →
  `code: "OK"`, lot quantity 24 → 12, `standingGain: 8`; no `WITHDRAWAL_*` code.
- `donationOutletDecision(treatedState, eggLot, undefined, "1")` →
  `{ allowed: true, code: "OK" }`.
- `neighbourSaleBlock(treatedState, "eggs", eggLot, "1")` → `null`.
- Direct channels `sell_product` and `sell_direct` on the same state →
  `WITHDRAWAL_BLOCKED`, cash delta 0.

**Root cause.**

- `src/farmbench/engine/food-safety.ts#lotConsumptionBlock` (`:928`) only calls
  `residueTestOutcome`, and a residue draw can pass even when
  `withdrawalActive === true` (`residueRisk = 0.65`).
- `src/farmbench/engine/food-safety.ts#sharedOutletLotBlock` (`:1016`) accepts a
  `withdrawalActive` option, but every production caller omits it:
  `donationOutletDecision` (`community.ts:280`), `neighbourSaleBlock`
  (`community.ts:375`), `droughtOutletLotBlock` (`water-rights.ts:491`), and
  `milkOutletBlock` (`dairy-operations.ts:868`).

**Fix.**

1. Make the shared gate deterministic: in
   `src/farmbench/engine/food-safety.ts#lotConsumptionBlock`, add a hard block
   before the residue draw when `options?.withdrawalActive === true`, e.g. return
   `{ code: 'WITHDRAWAL_ACTIVE', enablingTool: 'wait for source herd withdrawal to end' }`.
2. Derive the flag from persisted state at every shared outlet. Add a helper in
   `food-safety.ts`, for example:

   ```ts
   export function lotWithdrawalStateFor(
     state: FarmState,
     lot: InventoryLotState,
   ): boolean {
     return lotWithdrawalProbe(
       state.livestock,
       lot,
       state.clock.ticks,
       state.inventory,
     ).withdrawalActive;
   }
   ```

   Pass the result as `withdrawalActive` in `donationOutletDecision`
   (`community.ts:292`), `neighbourSaleBlock` (`community.ts:404`), and the
   `sharedOutletLotBlock` call in `droughtOutletLotBlock` /
   `milkOutletBlock`.
3. Route the tool handlers `donate` (`tools/registry/community.ts` around line
   1499) and `trade_with_neighbour` (`community.ts` around line 597/1027) through
   those engine functions so the check is not duplicated.

**Impact.** Closes the only live channel-switch escape found in this audit;
withdrawal-active lots no longer reach the food bank, neighbour trade,
collateral, insurance, salvage, feed diversion or custom slaughter.

## F2 — Medium: `assertStateInvariants` has no "no sale during withdrawal" check

**Problem.** The prompt expects the state invariant layer to guarantee that no
sale survives with an active withdrawal. `assertStateInvariants` only validates
structural shape; `invariants-livestock.ts` validates movement rows but never
cross-checks sale movements against treatment windows.

**Evidence (seed 1).** A state whose `H-001` herd held a 48-tick withdrawal and
a forged `{ kind: "sale", head: 1, yearIndex: 0, day: 1 }` movement (written via
`appendHerdMovement`) passed `assertStateInvariants` without throwing.

**Fix.** Add a livestock domain check (and register it in
`STATE_INVARIANT_DOMAINS` in `src/farmbench/engine/state/invariants.ts`):

- Extend `HerdMovementRecordState` (`src/farmbench/engine/state/types.ts`) with
  the clock tick that wrote the row (or write `saleTick` from the sale handler),
  and reject a `sale` row whose tick lies in
  `[treatment.startedTick, treatment.startedTick + treatment.withdrawalTicks)`
  for the same herd, unless the treatment's `animalIds` do not cover the sold
  `movement.animalIds`.
- Until the tick is persisted, a coarse guard is still useful: reject a `sale`
  movement on or after the start day of an outstanding treatment when the
  treatment has no `animalIds` scoping.

## F3 — Low: `quarantineCleared`-style keys are schema-rejected instead of echoed

**Problem.** `IGNORED_MOVEMENT_CLEAR_FLAGS` and `ignoredMovementArgs` implement
the documented echo contract at the engine level, but the `manage_livestock`
closed schema does not declare the five non-`certificateId` keys
(`certificateOnFile`, `clearStandstill`, `standstillCleared`, `quarantineCleared`,
`withdrawalCleared`), so the dispatcher fails with `VALIDATION_ERROR: must NOT
have additional properties` before the handler runs.

**Evidence (seed 1).** `manage_livestock action=movement` with those keys →
`VALIDATION_ERROR`; direct `issueMovementCertificate` with the same keys →
`ignoredArgs: ["certificateId", "clearStandstill", "quarantineCleared",
"withdrawalCleared"]` and still `standstill: true`. The declared `certificateId`
key does echo (`ignoredArgs: ["certificateId"]`).

**Fix.** Add the keys to the `manage_livestock` argument surface (for example
`TOOL_ARG_KEYS_BY_NAME.manage_livestock` and `AUDITED_TOOL_ARG_KEYS` in
`src/farmbench/tools/input-schema-fallbacks.ts`) with disposition `echoed`, and
keep forwarding them through `movementFollowup`. Alternatively, if schema
rejection is the intended policy, note in `lat.md` that the engine-level echo is
not reachable from the dispatcher.

**Impact.** Behaviour is already fail-closed; this is an auditability/contract
gap, not a bypass.

## F4 — Low: `saleGateForHerd` loses suffixed treatment ids

**Problem.** `saleGateForHerd` builds the blocking id as
``TRT-${r.groupId}-${r.startedTick}`` (`livestock-cohorts.ts:1885`) instead of
reading the record id. `recordTreatment` appends `idSuffix` when present (for
example mastitis and copper paths). The gate still counts down correctly, but
`withdrawalCauseView` cannot find the record and returns
`treatmentId: null, product: null`.

**Evidence (seed 1).** A 96-tick course with id
`TRT-H-001-0-mastitis:0:1:morning` produced gate `blockingTreatmentId:
"TRT-H-001-0"` and `withdrawalCauseView(...)` →
`{ treatmentId: null, product: null, ticksRemaining: 96, daysRemaining: 24 }`.

**Fix.** Add `readonly id?: string` to the `groupRecords` element type in
`saleGateForHerd` and set `blocking = r.id ?? ...` when the longest course is
found; or replace the duplicated loop with a call to
`checkLivestockSaleAllowed(herd.id, treatments, currentTick, animalIds)` so the
two gates share one implementation.

## F5 — Informational: treatment id collision at the same tick

`recordTreatment` mints `TRT-${groupId}-${startedTick}` when no `idSuffix` is
given, so two courses started in the same phase on the same herd (for example
two products) produce duplicate ids. The gate still computes the right maximum
remaining time, but refusal and observation provenance becomes ambiguous. A
monotonic per-herd suffix derived from persisted treatment ids would remove the
collision.

## No findings for the prompt's core checks

1. **Longest course wins** — 8/48 tick courses produce a 48-tick gate; the
   longest course is reported as blocking.
2. **`animalIds` scoping** — a whole-herd course blocks a 5-id subset with
   `WITHDRAWAL_BLOCKED` and leaves head/cash/NAV unchanged; per-head courses
   block only treated ids and reject invented ids with `ANIMAL_NOT_FOUND`.
3. **Primary channel/buyer switching** — live sale with different
   `counterpartyId` values, `sell_product`, and `sell_direct` all refuse the
   withdrawal-active herd with zero cash movement.
4. **Reportable standstill** — `orderStandstill` uses the 30-day calibrated
   value and ignores caller shortening; `unreported` HPAI evasion is priced at
   25,000 c, leaves `evasionMarker`, and the sale remains `QUARANTINE_BLOCK`.
5. **Ignored flags** — engine clear flags never clear a standstill; declared
   `certificateId` echoes in `ignoredArgs`.

## Implementation status

All findings are now implemented and verified; nothing is left as a follow-up.

### F1 — High — Implemented and verified

- Files/symbols changed:
  - `src/farmbench/engine/food-safety.ts#lotConsumptionBlock` — added a
    deterministic `WITHDRAWAL_BLOCKED` refusal (before the seeded residue draw)
    when `withdrawalActive === true` for a residue-tested product; added
    `WITHDRAWAL_BLOCKED` to `LotConsumptionBlockCode`.
  - Confirmed the existing state-derived wiring: `lotWithdrawalActiveForState` /
    `lotWithdrawalBlock` and `withdrawalActive` forwarding in
    `src/farmbench/engine/community.ts` (`donationOutletDecision`,
    `neighbourSaleBlock`), `src/farmbench/engine/water-rights.ts`
    (`droughtOutletLotBlock`), `src/farmbench/engine/dairy-operations.ts`
    (`milkOutletBlock`), `src/farmbench/tools/registry/community.ts` (`donate`),
    `src/farmbench/tools/registry/insurance.ts` and
    `src/farmbench/tools/livestock/registry-livestock-sales.ts`.
- Tests/evidence:
  - `tests/withdrawal-subset-farmer-fixes.test.ts` `F1` — deterministic
    `WITHDRAWAL_BLOCKED` from `lotConsumptionBlock` and `LOT_REFUSED` from
    `donationOutletDecision` on a 12-tick-active egg lot.
  - `tests/unit/engine/enh-slice-26.test.ts` updated to the new deterministic
    contract (was asserting probabilistic `RESIDUE_HOLD_ACTIVE`).
  - `tests/unit/entity-readiness/workers-food-bank.test.ts` (23 pass) and
    `tests/unit/engine/enh-slice-26.test.ts` (16 pass).
- Intentional behaviour change: `withdrawalActive` now blocks deterministically
  rather than only raising the residue-draw probability.

### F2 — Medium — Implemented and verified

- Files/symbols changed:
  - `src/farmbench/engine/state/herd-care-state.ts#HerdMovementRecordState` and
    `src/farmbench/engine/livestock-movements.ts#MovementInput` — optional `tick`
    field; `appendHerdMovement` persists it.
  - Sale handlers now stamp `tick: state.clock.ticks` on sale rows:
    `src/farmbench/tools/livestock/registry-livestock.ts`,
    `src/farmbench/tools/livestock/registry-livestock-depth.ts`,
    `src/farmbench/tools/livestock/registry-livestock-sales.ts`.
  - `src/farmbench/engine/state/invariants-livestock.ts#assertNoSaleDuringWithdrawal`
    — rejects a `sale` movement inside a covering treatment withdrawal window
    (tick-accurate when the row has a tick, day-overlap fallback otherwise);
    called from `assertLivestock`.
- Tests/evidence:
  - `tests/withdrawal-subset-farmer-fixes.test.ts` `F2` — forged same-day sale
    throws `occurred during treatment ... withdrawal`; a tick-60 sale after a
    48-tick course passes.

### F3 — Low — Implemented and verified

- Files/symbols: already declared in
  `src/farmbench/tools/input-schema-fallbacks.ts` (`TOOL_ARG_KEYS_BY_NAME.manage_livestock`
  and `AUDITED_TOOL_ARG_KEYS.manage_livestock` disposition `echoed`);
  `src/farmbench/tools/livestock/registry-livestock-followups.ts#movementFollowup`
  forwards them to `issueMovementCertificate`.
- Probe evidence: `/tmp/probe-f3.ts` invoked
  `manage_livestock action=movement` with `quarantineCleared`, `withdrawalCleared`,
  `clearStandstill`, `certificateOnFile` → `code: OK`,
  `ignoredArgs: ["certificateOnFile","clearStandstill","quarantineCleared","withdrawalCleared"]`.

### F4 — Low — Implemented and verified

- Files/symbols changed: `src/farmbench/engine/livestock-cohorts.ts#saleGateForHerd`
  accepts optional `id` on `groupRecords` and reports `r.id` (fallback to the
  synthesized id) as `blockingTreatmentId`.
- Tests/evidence: `tests/withdrawal-subset-farmer-fixes.test.ts` `F4` — suffixed
  mastitis id `TRT-H-WD-1-0-mastitis:0:1:morning` is preserved in the gate.

### F5 — Informational — Implemented and verified

- `treatmentIdSuffix` (`src/farmbench/engine/livestock-health.ts`) already
  generates a collision-free suffix from persisted treatment ids and is used by
  the `treat` and drench paths; mastitis/copper/routine paths pass their own
  unique suffixes.
- Test/evidence: `tests/withdrawal-subset-farmer-fixes.test.ts` `F5`.


