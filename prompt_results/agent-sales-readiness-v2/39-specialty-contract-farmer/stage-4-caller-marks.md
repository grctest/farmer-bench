# Stage 4 — Caller marks

**Works (source-verified).** `deriveIdentityRecord(state, lot, programmeId)` (`src/farmbench/tools/registry/markets-specialty.ts:286-360+`) takes only state, the persisted lot and the chosen programme — no caller-supplied identity fields. It rebuilds:

- seed chain and field from `seedChainForLot` (`:291-295`);
- hygiene/cleanout from `hygieneFor` and work orders (`:296-317`);
- bin preparation from `state.structures` (`:318-324`);
- variety/approved SKU/audit from the seed lot's own `specialtyIdentity` (`:328-361`).

The result is stamped back onto state with `withLotIdentity` (`:184-199`) and re-derived again on the settlement path (`:1177`). A caller cannot forge `varietyApproved`, `cleanoutHoursLogged`, `isolationDistanceM` or `programmeId` through sale arguments; any such fields are either absent from the schema or overwritten from state.

**Broken / missing.** No caller-mark defect in the gate itself. The mark is ignored as intended. (The visibility gap for stamped marks is F-01 in stage 1.)

**Fix.** None. Preserve the state-only signature of `deriveIdentityRecord`.

Grounding: `lat.md/provenance-integrity.md`, `lat.md/compliance-trade.md`, `lat.md/engine-support.md`.
