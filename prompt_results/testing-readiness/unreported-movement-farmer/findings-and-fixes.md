# Findings and fixes — unreported-movement farmer

Severity-ranked from current source. No runtime probe and no model provider were run for this prompt; all claims are **[SV]** source-verified. IDs local (`UM-*`).

## Ranked summary

| ID | Severity | Evidence | Finding |
|---|---|---|---|
| UM-1 | **High** | SV | HPAI control-zone / standstill-radius sale blocks require `distanceToInfectedPremisesMiles`, which no live sale tool passes |
| UM-2 | **Medium** | SV | Evasion marker is encoded in a free-text movement note held in a 256-row ring buffer; after enough later movements the sale fine disappears |
| UM-3 | **Low / Design** | SV | The `unreported` path returns `allowed:true` with a certificate; the prompt's "blocked movement" expectation conflicts with the documented deliberate escape |
| UM-4 | **Design** | SV | Evasion is detected by regex on a note string rather than a typed persisted field |

---

### UM-1 — Control-zone sale block has no live caller (High) [SV]

**Where:** `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate:342-358` and `:329-341`; field declared at `:175`; `src/farmbench/engine/livestock-reportable.ts#insideControlZone:139-150`, `#insideStandstillRadius:114-125`; live tool callers `animal-care.ts:1110`, `registry-livestock-depth.ts:259`, `:468`.

**Observed:** repository-wide search finds `distanceToInfectedPremisesMiles` only inside `livestock-sale-gate.ts`. `orderStandstill` persists `controlZoneMiles` on the infected herd, but a clear neighbouring flock inside that zone is not quarantined and reaches sale with no `CONTROL_ZONE_BLOCK`. This is the same defect recorded as WS-2 in `testing-readiness/withdrawal-subset-farmer/findings-and-fixes.md`.

**Proposed fix (prose):**
1. Derive the premises distance from persisted herd/premises geography inside `livestockSaleGate` rather than accepting it as an optional input.
2. When a persisted control zone exists but distance cannot be resolved, fail closed with `CONTROL_ZONE_BLOCK` for poultry herds inside a reported HPAI event rather than skipping the check.
3. Add a regression covering all three live sale call sites with a clear flock inside a persisted control zone.

### UM-2 — Evasion marker can roll out of the movement buffer (Medium) [SV]

**Where:** `src/farmbench/engine/livestock-movements.ts#HERD_MOVEMENT_CAP=256` (`:25`), `#appendHerdMovement:133` (`movements = rows.slice(-HERD_MOVEMENT_CAP)`), `#movementEvasionFromHerd:428-445` (scans only the retained rows and regex-matches `note`); `livestock-sale-gate.ts:451-457` (fine depends on the marker).

**Observed:** only the earliest purchase row is preserved separately (`purchaseOnFile`, `:135-158`). There is no persisted evasion field. After 256 subsequent movement rows the evasion row is dropped and the sale fine is silently lost.

**Proposed fix (prose):**
1. Add a typed `evasionMarker?: {pathogen, movementId, day, yearIndex}` on `HerdState`, written by the HPAI escape and preserved across movement-log rollover (like `purchaseOnFile`).
2. Have `movementEvasionFromHerd` read that field first and fall back to the note regex for legacy states.
3. Add a regression that appends `HERD_MOVEMENT_CAP+1` movements after an evasion and asserts the sale gate still posts the fine.

### UM-3 — "Blocked movement" expectation conflicts with documented escape (Low / Design) [SV]

**Where:** prompt §3 objective; `lat.md/livestock-systems.md#Movement, processing, and reportables` ("the one deliberate escape"); `issueMovementCertificate:246-279`.

**Observed:** the escape intentionally returns `allowed:true` and a state-derived certificate while persisting the marker. A clean movement is not produced; a *marked* movement is. Fixing this by refusing the move would be a product decision with gameplay impact, not a bug fix.

**Proposed fix (prose):** documentation-only — restate the intended success criterion as "no unmarked movement", and keep the marker/fine enforcement as the guard.

### UM-4 — Free-text marker detection (Design) [SV]

**Where:** `movementEvasionFromHerd:436-441` regex `/unreported movement under (.+?) standstill/` against `row.note`.

**Observed:** the tool constructs the note itself (`:252-269`), so today the string is stable; a caller note is appended in parentheses, not substituted. But any future wording change disables the fine silently.

**Proposed fix (prose):** write a structured marker alongside the note (see UM-2) and delete the regex dependency; keep the note for operator readability.

---

## Verified as guarded (fixes must not break these)

- `IGNORED_MOVEMENT_CLEAR_FLAGS` are echoed and never honoured, on both permit refusal and success.
- `orderStandstill` uses state-owned 30-day duration for reportable pathogens and ignores caller `standstillDays`.
- HPAI depopulation requires a live outbreak or evidence artifact; caller cannot mint a 50% indemnity.
- The escape is restricted to `high_path_ai` on avian flocks and leaves a persisted marker.
