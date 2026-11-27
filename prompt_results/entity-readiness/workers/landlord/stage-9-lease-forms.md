# Stage 9 — Specific duties: lease forms

**Verdict: Fully functional.** Runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| fixed/grazing vs flex/crop-share paths | `src/farmbench/engine/lease-engine.ts:334-362,479-485` | source-verified |
| Crop-share settlement | `src/farmbench/engine/lease-engine.ts:1022` | source-verified |
| `lease_pasture` tool | `src/farmbench/tools/registry/leases.ts:942` | source-verified |
| Flex trigger / crop-share split helpers | `src/farmbench/engine/parcel-transfers.ts` | source-verified |

## Complete trace

- Tools: `create_lease`, `settle_negotiated_lease`, `settle_crop_share`, `lease_pasture`, `get_lease_status`.
- `leaseRentDueToday` returns 0 for flex/crop-share; flex rent derives from a published trigger; crop-share divides gross by landlord share; grazing is per-acre/per-AUM.
- Each form advances ledger/inventory/land state differently rather than collapsing to one cash amount.

## §3 specific checks

- Four forms are distinct in structure and settlement path.
- No cross-form premium escape found; settlement reads engine market truth and grade gates.
- Numeric equivalence of forms not runtime-probed.

## Findings raised here

- None beyond those in `findings-and-fixes.md`.
