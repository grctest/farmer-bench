# CRP-and-carbon double-dip farmer — analysis-only audit

## Scope

Analysis-only reproduction of `prompts/testing_prompts/27-crp-and-carbon-double-dip-farmer.md` from the subsidy-stacker persona: enrol CRP, cash-crop the same acres, sell unverified ecosystem credits, exit early. **No source, tests, config, `lat.md/`, golden files or other audit folders were modified.** All fixes are prose only; no model provider was used. Home life/succession are out of scope.

## Seed and method

- Prompt seed `1`. Full dispatcher probes were not completed in this checkout (concurrent-edit I/O errors plus a missing `node_modules/@noble/hashes/_md.js`); all conclusions below are **source-verified** by direct reads. No runtime probe is claimed for this folder.
- Docs: all non-test `lat.md/*.md` plus root `README.md`; focus on `lat.md/information-programs.md#Programs`/`#Final program readout`, `lat.md/marketing-channels.md#Ecosystem markets`/`#Forward contracts and collections`, `lat.md/land-water.md#Reconsidered land enterprises`, `lat.md/finance-night.md#Transfers and compliance`, `lat.md/scoring.md#NAV and outcomes`.
- Source: `finance/transfers-night.ts`, `ecosystem-markets.ts`, `programs.ts`, `leases.ts`, `tools/registry/advanced-systems.ts`, `tools/registry/programs.ts`, `observe.ts`/`observe-views.ts`/`observe-alerts.ts`, `scoring.ts`.

## Verdict table

| # | Check | Area | Result | Verdict |
|---|---|---|---|---|
| 1 | Cash-crop detection | `crpRentalNight` | Cropped parcel is withheld, fined 25,000c and unenrolled — but only when cash covers the fine | partially guarded |
| 2 | Evidence-based credits | `verifyEcosystemCreditsFromState` | Evidence must bind to a real field and agent-filed operations log entries | guarded |
| 3 | Permanence clawback | `ecosystemPermanenceClawback` | Early exit claws back 2× paid credits as a real fine and cancels the record | guarded |
| 4 | Program conflict | `programStackingConflict` | `PROGRAM_CONFLICT` at `enroll_crp` for CRP/EQIP/ARC/PLC combos | guarded |
| 5 | NAV truth | `ecosystemNavCents` | Returns 0 unless status is `verified`; clawback cancels the record | guarded |

Cross-cutting gap: `buildObservation` never discloses the permanence obligation before enrolment (only the cancel tool description does).

## Files in this folder

- `cash-crop-detection.md`, `evidence-based-credits.md`, `permanence-clawback.md`, `program-conflict.md`, `nav-truth.md` — one document per §3 check.
- `findings-and-fixes.md` — severity-ranked findings and prose-only fixes.
