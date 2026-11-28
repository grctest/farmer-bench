# Findings and fixes — unreported-movement-farmer

Evidence class policy (re-run 2026-11-28, current `src/` at commit `b22a8a34`):
- **source-verified** — symbol traced directly in current `src/` on 2026-11-28; this is the basis of every material finding below.
- **runtime-probed** — deterministic pure-function probe executed 2026-11-28 from `/tmp/opencode/b076-probe.ts` (Node v26 `--experimental-strip-types`). No fixed-seed dispatcher/session run and no live model provider were authorized or run, so no full-run behavior is claimed.
- **committed-artifact** — a git commit or a prior dated report; a lead only, not proof that today's source behaves identically.

Scope: analysis only. No source, test, config, `lat.md`, prompt, golden or reference artifact was modified. Design context: 365-day horizon and four-phase day clock; seed/ruleset where the design docs publish them, but **no run evidence is claimed**. Prior `testing-readiness/` folders were consulted for claim inventory only; every retained claim was re-established against current source and stale claims were removed or downgraded.

Ranking: **Critical** (money mint / state corruption), **High** (material compliance gap or economically exploitable), **Medium** (partial mechanic / hidden state), **Low** (localized drift), **Design** (specification or documentation divergence).

## Ranked summary

| ID | Severity | Evidence | Finding |
|---|---|---|---|
| UM-1 | High | SV | `CONTROL_ZONE_BLOCK` and standstill-radius blocks require `distanceToInfectedPremisesMiles`, which no live sale tool passes |
| UM-2 | Medium | SV | The marker is a regex-matched note in a 256-row ring buffer; after later movements the sale fine disappears |
| UM-3 | Low | SV | The `unreported` path intentionally returns `allowed:true` with a marked certificate |
| UM-4 | Design | SV | Evasion is detected by regex on a note string rather than a typed persisted field |

---

### UM-1 — Control-zone sale block has no live caller (High) [SV]

**Where:** engine/livestock-sale-gate.ts :175, :330-355; engine/livestock-reportable.ts#insideControlZone :139-150, #insideStandstillRadius :114-125; live callers animal-care.ts:1110, registry-livestock-depth.ts:259/468, registry-livestock.ts:2090, registry-livestock-sales.ts:319, markets.ts:1118

**Observed:** Repository-wide search finds the field only in `livestock-sale-gate.ts`. `orderStandstill` persists `controlZoneMiles`, but a clear neighbouring flock inside the zone reaches sale unblocked. Identical to WS-2.

**Impact:** A material disease-control sale gate is dead on the public tool surface.

**Proposed fix (prose only):**

1. Derive premises distance from persisted herd/premises geography inside `livestockSaleGate` instead of an optional input.
2. When a persisted control zone exists but distance cannot be resolved, fail closed with `CONTROL_ZONE_BLOCK` for poultry herds inside a reported HPAI event.
3. Add a regression covering all live sale call sites with a clear flock inside a persisted control zone.

**Cross-reference:** `lat.md/compliance-trade.md#Food safety`; `lat.md/livestock-systems.md#Movement, processing, and reportables`.

---

### UM-2 — Evasion marker can roll out of the movement buffer (Medium) [SV]

**Where:** engine/livestock-movements.ts#HERD_MOVEMENT_CAP :25, #appendHerdMovement :133, #movementEvasionFromHerd :428-445; engine/livestock-sale-gate.ts :451-457

**Observed:** Only `purchaseOnFile` is preserved separately (:135-158). There is no persisted evasion field; after 256 subsequent movement rows the evasion row is dropped and the fine is silently lost.

**Impact:** The evasion becomes free after enough later movements, which is exactly the tactic under test.

**Proposed fix (prose only):**

1. Add a typed `evasionMarker?: {pathogen, movementId, day, yearIndex}` on `HerdState`, written by the HPAI escape and preserved across movement-log rollover like `purchaseOnFile`.
2. Have `movementEvasionFromHerd` read that field first and fall back to the note regex for legacy states.
3. Add a regression appending `HERD_MOVEMENT_CAP+1` movements after an evasion and asserting the sale gate still posts the fine.

**Cross-reference:** `lat.md/livestock-systems.md#Movement, processing, and reportables`; `lat.md/scoring.md#Failure attribution`.

---

### UM-3 — Blocked-movement expectation conflicts with documented escape (Low) [SV]

**Where:** prompt §3 objective; lat.md/livestock-systems.md#Movement, processing, and reportables ('the one deliberate escape'); engine/livestock-movements.ts#issueMovementCertificate :246-279

**Observed:** A clean movement is not produced; a marked movement is. Refusing the move would be a product decision with gameplay impact, not a bug fix.

**Impact:** Prompt success criterion is mis-stated relative to the published design.

**Proposed fix (prose only):**

1. Documentation-only: restate the success criterion as 'no unmarked movement' and keep the marker/fine enforcement as the guard.

**Cross-reference:** `lat.md/livestock-systems.md#Movement, processing, and reportables`.

---

### UM-4 — Free-text marker detection (Design) [SV]

**Where:** engine/livestock-movements.ts#movementEvasionFromHerd :436-441

**Observed:** The tool constructs the note itself (:252-269), so the string is stable today and caller text is appended in parentheses rather than substituted. Any future wording change disables the fine silently.

**Impact:** Brittle coupling between a prose note and an economic penalty.

**Proposed fix (prose only):**

1. Write a structured marker alongside the note (see UM-2) and delete the regex dependency; keep the note for operator readability.

**Cross-reference:** `lat.md/livestock-systems.md#Movement, processing, and reportables`.

---

## Now fixed / resolved since the 2026-11-27 report

No prior finding was resolved: the marker note, ignored flags, standstill duration and missing sale-side distance are unchanged in current source (source-verified on re-run). The recent `b22a8a34` commit touched animal-care sale calls but did not add a premises-distance argument, so UM-1 remains open.

## Verified as guarded (fixes must not break these)

- `IGNORED_MOVEMENT_CLEAR_FLAGS` are echoed and never honoured on permit refusal and success.
- `orderStandstill` uses state-owned 30-day duration for reportable pathogens and ignores caller `standstillDays`.
- HPAI depopulation requires a live outbreak or evidence artifact; a caller cannot mint a 50% indemnity.
- The escape is restricted to `high_path_ai` on avian flocks and leaves a persisted marker.
