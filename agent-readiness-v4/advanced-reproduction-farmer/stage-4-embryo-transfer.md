# Stage 4 — Embryo transfer (v4, seed 1)

**Works (F-04/F-07 still fixed).** `src/farmbench/engine/advanced-reproduction.ts#transferEmbryo:258-341` is paid (250000c), seeded, species-compatible, and writes the recipient's breeding state plus a bounded record on success (`#EmbryoTransferRecord` at `src/farmbench/engine/state/herd-state.ts:45-53`); fees post balanced ledger entries.

**Still-open (AR-03).** The donor herd is still never mutated: no embryo supply, cap, sire/dam, or EPD propagation. `transferEmbryo` maps only `recipientHerdId` (`:313-338`); `src/farmbench/engine/livestock-cohorts.ts:1149` still hardcodes newborn `inbreedingCoefficient: 0`. "Elite donor" remains cosmetic.

**Agent impact.** ET is a real money-and-state transaction on the recipient side, but the persona's donor-management decision has no mechanics. Source-verified, runtime not re-probed.
