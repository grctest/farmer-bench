# Stage 3 — Feedstock

The persona expects manure to be routed into the digester and herd size to change output. Neither half is implemented as a physical feedstock flow: no manure is deducted, no digester fill or throughput state exists, and biogas revenue is a fixed 400,000 cents regardless of head. Herd size does scale the *digestate* return (nitrogen and residue per application), so the herd has a real effect on one side of the loop but not on the sale. The "feedstock" stage is therefore a documentation-to-code gap rather than a dead helper.

## What works

- The herd sum used by the build gate (`state.livestock.reduce((total, herd) => total + herd.head, 0)`, `src/farmbench/engine/diversified-enterprises.ts:664`) is genuine live state, and the resulting head is persisted as `structure.capacity` with `capacityUnit: 'head'` at `:724-726`.
- `applyDigestate` scales its nutrient output with the same live herd sum: `nitrogenKgHa = Math.max(1, Math.round(head * 0.02))` and `residueKgHa += head * 0.5` (`src/farmbench/engine/diversified-enterprises.ts:822-828`), so a 150-head herd produces 3 kg/ha N and 75 kg/ha residue per application. This is a real, caller-reachable effect. [[lat.md/environmental-systems#Manure storage and valorization]]
- Broader manure systems exist and are live: `dailyManureKg`, `advanceManureStorageNight`, `haulManure` and `applyFinishedCompost` in `src/farmbench/engine/manure-storage.ts` with their own `manage_manure` tool seam ([[lat.md/environmental-systems#Manure storage and valorization]]). They are separate, working domains.
- The digester record (`DigesterState`, `src/farmbench/engine/diversified-enterprises.ts:145-153`) persists `installedYearIndex`, `installedDay`, `capitalCents`, `annualRevenueCents` and `lastSettledYearIndex`, giving the agent observable lifecycle state via `get_enterprise_status` (`diversification.ts:236-240`).

## What is broken or missing for an AI agent

- **No manure moves into the digester.** `buildDigester` only reads `head` to gate construction and to fill a display capacity; it does not decrement herd manure, create a feedstock store, or add a daily input. `settleBiogasRevenue` (`src/farmbench/engine/diversified-enterprises.ts:749-801`) reads only `digester.annualRevenueCents` and `lastSettledYearIndex`; there is no feedstock term in the settlement. No `manureKgFed`, `digestateKg` or digester-fill field exists in `DigesterState` (`:145-153`).
- **Herd size does not change biogas revenue.** `annualRevenueCents: 400_000` is a literal set at build time (`:708`) and posted verbatim at settlement (`:771-779`). A 100-head herd and a 1,000-head herd pay the same flat amount. This is the "flat annual revenue" the prompt describes, so it is a scope/observability gap rather than a hidden bug, but the design doc's "gates on herd size" wording can mislead an agent into expecting scaled output. [[lat.md/enterprise-economics#Diversified enterprises]]
- **No feedstock observation.** `Observation.diversified` is counts only (`src/farmbench/engine/observe.ts:650-655,2032-2035`) and no alert mentions feedstock or digester throughput, so the agent cannot tell whether the digester is "fed" at all.

## How to fix

- Add bounded `manureFedKgYearIndex`/`feedstockKg` fields to `DigesterState` (or a dedicated seam) and debit daily manure production from `src/farmbench/engine/manure-storage.ts#dailyManureKg` into it in a nightly system; surface the balance in `get_enterprise_status` and `Observation.diversified`.
- If flat revenue is the intended product decision, rename the documentation from "herd-size-gated" to "herd-size-gated, flat-payout" and return `herdHead` and `annualRevenueCents` together in settlement data so the agent can verify the flatness.
- Optionally scale a documented portion of revenue by feedstock actually delivered, with a published cap, and add a seeded test that a 200-head farm pays more than a 100-head farm if scaling is introduced.

## Evidence

Source-verified: `diversified-enterprises.ts:145-153,664,708,720-730,749-801,822-828`; `diversification.ts:236-240`; `observe.ts:650-655,2032-2035`; [[lat.md/environmental-systems#Manure storage and valorization]] naming the live manure-storage helpers. The seed-1 driver probe invoked no digester or manure-storage tool, so there is no runtime feedstock observation; the absence is established by reading the full `DigesterState` definition and all four section-4 helpers.
