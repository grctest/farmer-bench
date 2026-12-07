# Findings and fixes — crops-only farmer

Ranked by severity. Counts: **Critical 0 · High 0 · Medium 0 · Low 2.**

No core-loop defect was proven in this bounded source pass; the two items below are localized documentation/constant drift. Absence of a proven defect is not proof of runtime success.

---

## CRO-A — Design-doc references in the audit contract point at archived files

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md`, `lat.md/navigation.md` are absent; content lives in `latest_plans/archive/`.
- **Why:** Following the prompt literally yields missing reads and risks treating archived status as current truth.
- **Fix:** Restore current versions under `lat.md/` or update the prompt reference list and mark the archive historical.
- **Positive regression:** Every prompt-named path resolves.
- **Negative regression:** A link checker flags the missing path.

---

## CRO-B — Dryer per-call cap documents a window-hours derivation it does not use

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/drying.ts#MAX_DRYER_BUSHELS_PER_CALL` (`:64-65`)
- **Why:** The comment says the ceiling is "default window hours x provisional hourly throughput", but the code is `PROVISIONAL_DRYER_CAPACITY_BU_PER_HOUR * 10` with a literal `10`. If the default dryer window ever changes, the published cap and its explanation silently diverge.
- **Fix:** Introduce a `DEFAULT_DRYER_WINDOW_HOURS = 10` constant and derive the cap from it, or correct the comment to state the literal 10-hour basis.
- **Positive regression:** Changing the window constant changes the cap and the comment remains true.
- **Negative regression:** A test asserts `MAX_DRYER_BUSHELS_PER_CALL === PROVISIONAL_DRYER_CAPACITY_BU_PER_HOUR * DEFAULT_DRYER_WINDOW_HOURS`.
