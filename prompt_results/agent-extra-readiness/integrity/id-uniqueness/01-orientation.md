# Stage 1 — Orientation

Question: enumerate the twelve id collections plus machine and operator ids and the uniqueness promise for each.

## What works

- `src/farmbench/core/ids.ts#ID_PREFIXES` fixes twelve run-local prefixes: field `F`, machine `M`, implement `I`, worker `W`, herd `H`, lot `L`, bin `B`, parcel `P`, contract `C`, work order `WO`, policy `POL`, document `DOC` (source-verified).
- The invariant hub enforces uniqueness across the twelve id collections plus bound machine and operator ids (`lat.md/invariants.md#Invariant hub`), and many extended collections have their own unique-id checks (e.g. apiary releases are globally unique, work-order ids, posting ids, spill ids, vehicle records).
- `parseId` rejects non-canonical forms before branding, so a wrong-kind id cannot masquerade.

## What is broken or missing

- The "twelve collections" wording hides that dozens of extended collections (scheduled items, notices, spills, imagery orders, consultations, controls, …) mint their own ids with ad-hoc schemes; those are where recycling risk lives.

## Evidence

- Source-verified: `ids.ts` lines 4–17, 90–111; `invariants.ts` id checks.
