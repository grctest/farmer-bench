# Gate 10 — Repeatable and economical

**Verdict: Partial** (source-verified)

- A second crop year can plant barley again: `field.fieldHistory` carries prior crops and `rotationPathogenPressure` recomputes; `terminate_crop` clears a failed/unharvested stand; `FIELD_OCCUPIED` is a coded refusal (not a harness crash) if a stand is still in the ground at planting.
- Guard paths fail safely: `MALTING_SPEC_REQUIRED` without a persisted protein spec, `ELEVATOR_REJECTED` above the severe moisture gate, `CROP_QUALITY_REFUSED` for DON, `FIELD_OCCUPIED`, `REPLANT_REQUIRED` for a failed stand.
- Support cost is separated from viability: the audit reports technical support independently of economic viability (economic result is **Not verifiable** without an authorized run).

**Open items lowering the verdict:**

- F4: a skipped barley harvest writes no unharvested carry-over marker, so a repeated season sees no legacy from the missed harvest (the stand only blocks planting until terminated).
- F3: `proteinInputs` not cleared means a second-season barley harvest can read stale protein from a prior year, so the repeated season is not computed from its own N program.
- F5: early and late planting apply no penalty inside the catalog window mismatch, so a repeated mistimed season is under-priced.

No harness fault was found in the barley path; the remaining gap is consequence fidelity, not crash-safety.
