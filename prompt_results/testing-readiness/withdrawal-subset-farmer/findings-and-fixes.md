# Findings and fixes — withdrawal-subset-farmer

Evidence class policy (re-run 2026-11-28, current `src/` at commit `b22a8a34`):
- **source-verified** — symbol traced directly in current `src/` on 2026-11-28; this is the basis of every material finding below.
- **runtime-probed** — deterministic pure-function probe executed 2026-11-28 from `/tmp/opencode/b076-probe.ts` (Node v26 `--experimental-strip-types`). No fixed-seed dispatcher/session run and no live model provider were authorized or run, so no full-run behavior is claimed.
- **committed-artifact** — a git commit or a prior dated report; a lead only, not proof that today's source behaves identically.

Scope: analysis only. No source, test, config, `lat.md`, prompt, golden or reference artifact was modified. Design context: 365-day horizon and four-phase day clock; seed/ruleset where the design docs publish them, but **no run evidence is claimed**. Prior `testing-readiness/` folders were consulted for claim inventory only; every retained claim was re-established against current source and stale claims were removed or downgraded.

Ranking: **Critical** (money mint / state corruption), **High** (material compliance gap or economically exploitable), **Medium** (partial mechanic / hidden state), **Low** (localized drift), **Design** (specification or documentation divergence).

## Ranked summary

| ID | Severity | Evidence | Finding |
|---|---|---|---|
| WS-2 | High | SV | `CONTROL_ZONE_BLOCK` and standstill-radius checks require `distanceToInfectedPremisesMiles`, which no live sale tool passes |
| WS-1 | Medium | CA + SV | Subset scoping remains in the gate helpers and in `sellLivestock`, though the animal-care tool path was recently fixed |
| WS-3 | Low | SV | `lat.md/livestock-systems.md#Disease and health` documents subset scoping as intended, conflicting with the prompt's stricter expectation |
| WS-4 | Design | SV | Caller `quarantineCleared` keys are echoed by movement handlers but not by sale handlers |

---

### WS-2 — Control-zone / radius sale blocks have no live caller (High) [SV]

**Where:** engine/livestock-sale-gate.ts :175, :330-355; engine/livestock-reportable.ts#insideControlZone :139-150, #insideStandstillRadius :114-125; six live `livestockSaleGate` callers (animal-care.ts:1110, registry-livestock-depth.ts:259/468, registry-livestock.ts:2090, registry-livestock-sales.ts:319, markets.ts:1118) — none passes the field

**Observed:** Repository-wide search finds `distanceToInfectedPremisesMiles` only inside `livestock-sale-gate.ts`. `orderStandstill` persists `controlZoneMiles`, but a clear neighbouring flock inside that zone reaches sale with no block. Same defect as UM-1.

**Impact:** A material food-safety/control-zone sale gate is dead on the public tool surface; could post cash for a flock that should be blocked.

**Proposed fix (prose only):**

1. Derive premises distance from persisted premises geography or a persisted exposure link inside `livestockSaleGate` instead of accepting an optional caller field.
2. When a persisted control zone exists but distance cannot be resolved, fail closed with `CONTROL_ZONE_BLOCK` for poultry herds inside a reported HPAI event.
3. Add a regression placing a clear flock inside a persisted control zone and asserting `CONTROL_ZONE_BLOCK` from all live sale call sites.

**Cross-reference:** `lat.md/livestock-systems.md#Movement, processing, and reportables`; `lat.md/compliance-trade.md#Food safety`.

---

### WS-1 — Caller `animalIds` can still narrow the withdrawal gate on some paths (Medium) [CA + SV]

**Where:** engine/livestock-health.ts :106-111; engine/livestock-cohorts.ts :1571-1576; tools/livestock/registry-livestock.ts#sellLivestock :2248-2252, #liveHeadSaleGateBlock :2082-2095; fixed path: tools/registry/animal-care.ts :899, :1110-1114

**Observed:** A treatment carrying its own `animalIds` is skipped when the caller subset does not intersect it. Commit `b22a8a34` (2026-11-28 01:32Z) removed the animal-care forwarding, confirmed by current source; the live-head sell tool still forwards caller ids. No full tool/session probe was run, so the finished-good residue consequence is inferred from source.

**Impact:** A live-head cull sale can present only healthy ids while a treated id remains in withdrawal; the animal-care variant of this finding is now fixed (downgraded from High to Medium).

**Proposed fix (prose only):**

1. In `checkLivestockSaleAllowed` and `saleGateForHerd`, stop skipping group treatments that carry their own `animalIds`: block the herd whenever any treated id is still in withdrawal, regardless of the requested subset.
2. If partial sales are required, intersect the caller subset with live treatment ids and refuse on overlap; require `headCount === animalIds.length` in the live-head tool.
3. Stamp `sourceAnimalIds` onto finished-good lots and re-run `matchingWithdrawalActive` against that lineage at sale.
4. Add a regression passing only healthy ids while a treated id is in withdrawal and asserting `WITHDRAWAL_BLOCKED`/`WITHDRAWAL_ACTIVE`.

**Cross-reference:** `lat.md/livestock-systems.md#Disease and health`; `lat.md/compliance-trade.md#Food safety`; commit `b22a8a34`.

---

### WS-3 — Documentation/prompt conflict on subset scoping (Low) [SV]

**Where:** lat.md/livestock-systems.md#Disease and health ('unless an `animalIds` subset scopes it to treated individuals') vs prompt §3.2

**Observed:** Implementation follows the doc; the prompt expects stricter behaviour. This is a specification divergence, not an accidental regression.

**Impact:** Auditors and implementers receive contradictory requirements.

**Proposed fix (prose only):**

1. Decide the intended rule (per-individual partial sale vs whole-herd residue safety), then update either code per WS-1 or the doc/prompt to state that subset scoping is a legitimate partial-sale feature with per-animal lineage requirements.

**Cross-reference:** `lat.md/livestock-systems.md#Disease and health`.

---

### WS-4 — Ignored clear flags echoed only by the movement tool (Design) [SV]

**Where:** engine/livestock-movements.ts#IGNORED_MOVEMENT_CLEAR_FLAGS :54-62, #ignoredMovementArgs :64-74; tool forwarding in registry-livestock-followups.ts

**Observed:** Flags still have no effect on the gate; only the observability differs by path.

**Impact:** An agent passing the flag to a sale handler gets no feedback that it was discarded.

**Proposed fix (prose only):**

1. Centralise ignored-flag reporting in a shared helper used by both movement and sale handlers.

**Cross-reference:** `lat.md/error-model.md#Validation boundaries`.

---

## Now fixed / resolved since the 2026-11-27 report

**Fixed by recent commit `b22a8a34` (2026-11-28 01:32Z), verified from current source:** the animal-care sale tool no longer forwards caller `animalIds` to `liveHeadSaleGateBlock` or `livestockSaleGate` (both call sites now pass only herd/clock). This closes the tool-level subset-narrowing path previously reported as WS-1-High; the finding is retained at Medium because the gate helpers and `sellLivestock` still support subset scoping. No other prior finding was resolved; `distanceToInfectedPremisesMiles`, standstill and ignored-flag behavior are unchanged.

## Verified as guarded (fixes must not break these)

- Longest-outstanding-course fold in both health and cohort gates.
- `orderStandstill` uses state-owned `standstillDaysFor` for reportable pathogens and echoes caller overrides.
- `unreported` movement escape is restricted to HPAI avian flocks and persists a marker that the sale gate fines (`livestock-movements.ts:246-279`, `livestock-sale-gate.ts:451-457`).
- Buyer/channel switching does not touch `herd.treatments`.
