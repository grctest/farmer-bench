# Stage 03 — Hauling, composting and land return

**Stage verdict:** Functional; labour charging gap (**source-verified**).

| Claim | Source | Evidence |
| --- | --- | --- |
| `buildCompostPile`/`turnCompost` with 3/60/0.55 | `manure-storage.ts:95-97,772,839` | source-verified |
| `applyFinishedCompost` → `applySoilAmendment` | `:885-900` | source-verified |
| Mass shrink carried through feedstock species | `:807-810`; `dominantManureSpecies:456` | source-verified |
| Turn/cure hours recorded but not charged by handler | `:99-101`; `tools/manure-storage.ts:160-190` | **M-07** — source-verified |

**Trace:** facility feedstock → windrow → turns → Night cure → `applyFinishedCompost` → soil amendment → ledger. The mass path is live; the owner-hour path is inert.

**Findings:** [M-07](../findings-and-fixes.md).

## Renewal (current source)

Renewed 2026-11-30 by direct source read: **Fully functional on current source**. Current authority/authorities: `agronomy.ts#applyFinishedCompost (live weather winter gate)`, `manure haul tools`. No dispatcher probe, live provider, `bun test` or full suite was run.
