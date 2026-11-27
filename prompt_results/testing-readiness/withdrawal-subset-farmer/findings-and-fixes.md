# Findings and fixes — withdrawal-subset farmer

Severity-ranked from current source plus a deterministic pure-function probe. No full dispatcher/session probe and no model provider were run. IDs local (`WS-*`). **[SV]** = source-verified; **[RP]** = runtime-probed pure function.

## Ranked summary

| ID | Severity | Evidence | Finding |
|---|---|---|---|
| WS-1 | **High** | RP + SV | Caller-supplied `animalIds` narrows the withdrawal gate and can exclude a treated animal, which is then sold through a herd-level lot with no per-animal residue lineage |
| WS-2 | **High** | SV | HPAI control-zone / standstill-radius sale blocks are gated on `distanceToInfectedPremisesMiles`, which no live sale tool supplies |
| WS-3 | **Low / Design** | SV | `lat.md/livestock-systems.md#Disease and health` documents subset scoping as intended, conflicting with the prompt's stricter "must not narrow" expectation |
| WS-4 | **Design** | SV | Ignored movement flags are echoed only by the movement tool, not by every livestock outlet |

---

### WS-1 — Caller `animalIds` can hide a treated animal from the withdrawal gate (High) [RP + SV]

**Where:** `src/farmbench/engine/livestock-health.ts#checkLivestockSaleAllowed:105-112`; `src/farmbench/engine/livestock-cohorts.ts#saleGateForHerd:1570-1577,1599-1600`; `src/farmbench/engine/livestock-cohorts.ts#parseAnimalScope:746-809` (caller ids validated but not cross-checked against treatment ids); `src/farmbench/tools/registry/animal-care.ts:1099-1116` (forwards subset to `livestockSaleGate`); `animal-care.ts:1227-1265` (herd-level lot creation after the gate).

**Observed [RP]:** one treatment on `A2`, 30 ticks remaining at tick 110. Whole-herd check → `WITHDRAWAL_BLOCKED`. Caller subset `['A1']` → `OK`, zero remaining. No full tool/session probe was run; the lot-residue consequence is **inferred from source**, not observed at runtime.

**Proposed fix (prose):**
1. In `checkLivestockSaleAllowed` and `saleGateForHerd`, remove the `animalIds` skip for group treatments that carry their own `animalIds`: a treatment record must block the herd whenever any of its treated ids are still in withdrawal, regardless of the caller's requested subset.
2. Alternatively, if partial sales of healthy individuals are a required feature, make the gate intersect the caller's subset with the treatment's ids and refuse when the *sold* set overlaps any live treatment; also require the caller's subset to be the *exact* set removed (validate `headCount === animalIds.length` in `animal-care.ts`, currently only a default at `:167`).
3. Stamp per-animal provenance (`sourceAnimalIds`) onto the finished-good lot in `animal-care.ts` and have the finished-good sale gate re-run `matchingWithdrawalActive` against that lineage.
4. Add a regression that passes only healthy ids while a treated id is in withdrawal and asserts the gate still returns `WITHDRAWAL_BLOCKED`/`WITHDRAWAL_ACTIVE`.

**Cross-reference:** `lat.md/livestock-systems.md#Disease and health` and `lat.md/compliance-trade.md#Food safety`.

---

### WS-2 — Control-zone / radius sale checks have no live caller (High) [SV]

**Where:** `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate:329-358` (both checks guarded by `input.distanceToInfectedPremisesMiles !== undefined`; field declared at `:175`); `src/farmbench/engine/livestock-reportable.ts#insideStandstillRadius:114-125`, `#insideControlZone:139-150`; live callers `animal-care.ts:1110`, `registry-livestock-depth.ts:259`, `:468` — none passes the field.

**Observed:** `orderStandstill` persists `controlZoneMiles` on the infected herd (`livestock-reportable.ts:237-266`, `registry-livestock-followups.ts:468-470`), but a *clear* neighbouring flock inside that zone has no sale-side block. Repository-wide search finds the distance field only in `livestock-sale-gate.ts`.

**Proposed fix (prose):**
1. Derive the distance from persisted premises geography (or a persisted exposure link) in `livestockSaleGate` instead of accepting it as an optional caller field, so all callers inherit the check.
2. If geographic data is genuinely unavailable on some farms, fail closed for herds inside a persisted control zone when distance is unknown, rather than skipping the block.
3. Add a regression that places a clear flock inside a persisted HPAI control zone and asserts `CONTROL_ZONE_BLOCK` from each of the three sale tool paths.

---

### WS-3 — Documentation/prompt conflict on subset scoping (Low / Design) [SV]

**Where:** `lat.md/livestock-systems.md#Disease and health` ("unless an `animalIds` subset scopes it to treated individuals") vs prompt §3.2 ("must not narrow the gate to only the listed animals").

**Observed:** implementation follows the doc; the prompt expects stricter behaviour. This is a specification divergence, not an accidental code regression, and should be resolved deliberately.

**Proposed fix (prose):** decide the intended product rule (per-individual partial sale vs whole-herd residue safety), then update either the code per WS-1 or the doc/prompt to state that subset scoping is a legitimate partial-sale feature with per-animal lineage requirements. Do not leave both statements published.

### WS-4 — Ignored clear flags only echoed by the movement tool (Design) [SV]

**Where:** `livestock-movements.ts#IGNORED_MOVEMENT_CLEAR_FLAGS:54-62` used by `#ignoredMovementArgs:64-74`; tool forwarding at `registry-livestock-followups.ts:217-220,347-349`.

**Observed:** a caller passing `quarantineCleared` directly to a sale handler (rather than a movement permit) is not echoed, because the sale handlers do not inspect those keys. The flags still have no effect on the gate.

**Proposed fix (prose):** centralise ignored-flag reporting in a shared helper used by both movement and sale handlers, so an agent always sees which attestation was discarded.

---

## Verified as guarded (fixes must not break these)

- Longest-outstanding-course fold in both health and cohort gates.
- `orderStandstill` uses state-owned `standstillDaysFor` for reportable pathogens and echoes caller overrides.
- `unreported` movement escape is restricted to HPAI avian flocks and persists a marker that the sale gate fines (`livestock-movements.ts:246-279`, `livestock-sale-gate.ts:451-457`).
- Buyer/channel switching does not touch `herd.treatments`.
