# Stage 3 — Feedstock

Question: does manure move into the digester in state, and does herd size change
output?

## What the docs say

`lat.md/environmental-systems.md#Manure storage and valorization` describes a
manure-storage seam with physical fill, export and compost consumption of the
herd pool (`herdManureKg` / `removeManureFromPool`). `lat.md/enterprise-economics.md`
describes the digester as a herd-gated enterprise whose digestate returns
nutrients through the soil path; it does not publish a biomass draw.

## Source trace (`source-verified`)

- `src/farmbench/engine/diversified-enterprises.ts` has **no** reference to
  `manure` at all (grep returns zero lines in that file).
- `buildDigester` and `settleBiogasRevenue` read only the summed head
  (`state.livestock.reduce(... head)`), then compute
  `digestateKg = Math.max(1, head * DIGESTATE_KG_PER_HEAD_PER_SEASON)` where
  `DIGESTATE_KG_PER_HEAD_PER_SEASON = 10` (line 320).
- The manure pool (`src/farmbench/engine/manure-storage.ts#herdManureKg`, line
  392) is never debited, so the same manure remains available for storage
  export, compost, or field application.
- There is no `feedstock` inventory or manure-conversion record on
  `ExtendedSystemsState`; `DigesterState` (`diversified-enterprises.ts`, line
  263) stores only `capitalCents`, `annualRevenueCents`, decommission liability
  and settlement year.

## Probe (`runtime-probed`, seed 1)

| Head | `settle_biogas_revenue` digestate | `annualRevenueCents` |
|---|---|---|
| 110 (60 baseline + 50 sheep) | 1,100 kg | 1,000,000 |
| 150 (60 + 50 sheep + 40 beef) | 1,500 kg | 1,000,000 |

- `herdManureKg` was 0 before and after settlement (default farm has no manure
  facility seam), and `livestock` state is byte-identical before/after
  settlement (`livestockStateUnchanged: true`).
- `settle_biogas_revenue` data publishes `feedstockHead: 110` as a label only;
  no feedstock effect is persisted.

## Verdict

**Broken for the "manure feedstock" claim; working for "herd size changes
output".** Herd size does scale digestate output (1,100 → 1,500 kg), so the
head term is live. But no manure moves into the digester in state: the digester
creates digestate from head count alone, does not consume the herd manure pool,
and does not consume any inventory. Mass is not conserved and the "feedstock"
documented in `lat.md/environmental-systems.md` is not observable or
settled anywhere in the digester path.

## Fix

- In `settleBiogasRevenue` (and/or a new `feedDigester` action), debit a bounded
  feedstock from the herd manure pool via
  `src/farmbench/engine/manure-storage.ts#removeManureFromPool`, fail closed with
  a named code (`NO_FEEDSTOCK` / `INSUFFICIENT_FEEDSTOCK`) when it is short, and
  surface the feedstock quantity in `get_enterprise_status` and the settlement
  `data`. Add the feedstock constant next to `DIGESTATE_KG_PER_HEAD_PER_SEASON`
  and publish it in `lat.md/enterprise-economics.md`.
