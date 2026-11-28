# Stage 4 — Canonical envelope

## Contract

`toCanonical`/`parseCanonicalEnvelope` are documented as the boundary envelope constructor/validator.

## Implementation and live-caller chain

`engine/state/canonical.ts:17-67` defines `toCanonical`, `encodeCanonical`, `hashCanonical`, `parseCanonicalEnvelope`, `roundTripCanonical`; `model-canonical.ts:49-77` wraps them. `grep` across `src/` finds definitions plus wrapper references only — boundary serialization actually uses `core/canonical.ts#canonicalStringify` in `snapshot-storage.ts:72,185,204,240,307,317,335`.

## Evidence

- **source-verified:** complete caller inventory for both modules.
- **committed-artifact:** `lat.md/state-model.md#Canonical envelopes`.

## Verdict

**Broken — [F1](findings-and-fixes.md):** published helpers with no live caller; the documented envelope contract is not the runtime contract.

See [findings-and-fixes.md](findings-and-fixes.md) for severity-ranked findings and exact fixes.
