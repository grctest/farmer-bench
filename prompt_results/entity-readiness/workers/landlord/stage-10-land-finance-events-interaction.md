# Stage 10 — Interaction with land, finance and events

**Verdict: Mostly functional.** Runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| Opening lease binds a parcel and landlord id | `src/farmbench/engine/scenario.ts:370-386` | source-verified |
| Lease/field uniqueness invariant | `src/farmbench/engine/state/invariants.ts:1132-1147` | source-verified |
| Conservation enrollment restriction | `src/farmbench/tools/registry/leases.ts:1700-1706` | source-verified |
| Market truth in live sale settlement | `src/farmbench/tools/registry/logistics.ts:1461-1469` | source-verified |

## Complete trace

- Lease binds `parcelId`/`landlordId`; invariants reject two active leases on one parcel/field.
- Rent and clawback post to the ledger; NAV prices standing and lease assets.
- Crop-share output sale uses the shared settlement ticket path with grade/price gates; no caller-supplied price in the live lot path.

## §3 specific checks

- A lease binds a real field; conservation set-asides are stored on the agreement.
- No bypass found where a lease path pays a caller-supplied price.
- Clawback cash cap remains LD-03.

## Findings raised here

- LD-03 (Medium)
