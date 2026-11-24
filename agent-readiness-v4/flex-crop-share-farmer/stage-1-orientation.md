# Stage 1 — Orientation (v4)

**Works now.** `get_lease_status` and `get_upcoming_obligations` publish the opening lease, rent dues and dated installments; notice/renewal deadlines are produced in `src/farmbench/engine/observe-alerts.ts:406-433`. `create_lease` requires a catalog `parcelId` and materializes a leased parcel plus plantable field (`src/farmbench/tools/registry/leases.ts:90-188`); four structures are expressible.

**Fixed since v3.** F5: `upcomingObligationItems` now skips `flex`/`crop_share` base rent (`src/farmbench/engine/finance/obligations-night.ts:184`), so the payable wall no longer shows phantom installments. F8: the seeded lease carries `parcelId` (`src/farmbench/engine/scenario.ts:336`).

**Still-open (F10).** `lease_notice` and `lease_renewal` deadlines are pushed with `enablingTool: null` (`observe-alerts.ts:413,420`). Source-verified, runtime not re-probed.

**Fix.** Name `give_lease_notice`/`get_lease_status` as enabling tools; see `findings-and-fixes.md#F10`.
