# CRP-and-carbon double-dip farmer — re-audit (2026-11-28)

Analysis-only reproduction of `prompts/testing_prompts/27-crp-and-carbon-double-dip-farmer.md` against the **current** `src/` and `lat.md/`: enrol CRP, cash-crop the same acres, sell credits without operations evidence, exit early. **No source, tests, config, `lat.md/`, golden/reference artifacts or folders outside this one were modified.** Fixes are prose only; no provider was invoked; home life/succession are out of scope.

## Evidence labels

- **source-verified** — direct read of the cited current symbol.
- **runtime-probed** — provider-free `bun` evaluation of a current export.
- **committed-artifact** — committed JSON/fixture/manifest read directly; none relied on here.

## Re-audit method

Seed `1` per prompt (no provider). Docs: all non-test `lat.md/*.md` plus root `README.md`, focusing on `information-programs.md#Programs`, `marketing-channels.md#Ecosystem markets`, `land-water.md#Reconsidered land enterprises`, `finance-night.md#Transfers and compliance`, `scoring.md#NAV and outcomes`. Source: `finance/transfers-night.ts`, `ecosystem-markets.ts`, `programs.ts`, `leases.ts`, `tools/registry/advanced-systems.ts`, `tools/registry/programs.ts`, `observe*.ts`.

## Verdict table

| # | §3 check | Area | Current result | Verdict | Evidence |
|---|---|---|---|---|---|
| 1 | Cash-crop detection | `crpRentalNight` | Cropped parcel withheld, fined 25,000c and unenrolled — but fine skipped when cash short | partially guarded | source-verified |
| 2 | Evidence-based credits | `verifyEcosystemCreditsFromState` | Evidence must bind to a real field and agent-filed operations log | guarded | source-verified |
| 3 | Permanence clawback | `ecosystemPermanenceClawback` | Early exit claws back 2× paid credits; obligation not disclosed in observation | guarded settlement / unguarded disclosure | source-verified |
| 4 | Program conflict | `programStackingConflict` | `PROGRAM_CONFLICT` at enrolment for stacked programmes | guarded | source-verified |
| 5 | NAV truth | `ecosystemNavCents` | Zero unless verified; clawback cancels the record | guarded | source-verified |

## Bottom line

The economic core holds: credits fail closed, early exit claws back 2×, conflicts are rejected, and NAV prices only verified/unsettled credits. Two Medium defects remain (underfunded fine, undisclosed permanence) plus design notes. One prior claim is corrected in this pass — see `findings-and-fixes.md`.

## Files

`cash-crop-detection.md`, `evidence-based-credits.md`, `permanence-clawback.md`, `program-conflict.md`, `nav-truth.md`; `findings-and-fixes.md`.
