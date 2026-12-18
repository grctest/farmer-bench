# 66 - The agritourism-season-revenue farmer

Audit of one narrow sales lens: seasonal agritourism offerings, headcount gating, the
non-crop policy requirement, standing-scaled gross and separate labour postings - and
whether that produces real agritourism cash rather than a cosmetic figure.

- Prompt: `prompts/sales-prompts/66-agritourism-season-revenue-farmer.md`
- Codebase: `/workspace/farmer-bench`
- Fixed seed: `--seed 1`
- Re-run: this folder was regenerated in place (`prompt_results/agent-sales-readiness-v2/agritourism-season-revenue-farmer/`).

Evidence labels used in the stage documents:

- **source-verified** - read directly from the named file/symbol.
- **runtime-probed** - produced by the targeted dispatcher probe on seed 1
  (`bun /tmp/opencode/agri-probe.ts`, output `/tmp/opencode/agri-probe.out`). No day loop and no
  test suite was run; the probe drives the real dispatcher on the real opening state and only
  moves the session clock by hand.
- **projected** - derived from source constants, not measured.

## Verdict

**Works, with material gaps.** The offering is a real, registered, phase-gated mutation:

- `offer_agritourism` is live in `TOOL_REGISTRY` via `diversificationToolEntries`
  (`src/farmbench/tools/registry.ts:195`) and refuses out-of-season events, oversized headcounts,
  exhausted daily owner-hour budgets and missing/insufficient non-crop cover.
- Gross is engine-derived from `AGRITOURISM_OFFERINGS`, scaled by neighbour standing; there is no
  caller price argument.
- Revenue and labour post as two separate balanced ledger entries and standing really moves
  (probe: cash +91,800c, NAV +92,200c, standing 50 -> 51 on one 60-head u-pick event).
- Non-crop cover is decoded from persisted policy state, not attested by the caller
  (`nonCropCoverageForAgritourism` in `src/farmbench/engine/programs.ts:1129`).

But the season loop is not ready for a full-year agent:

1. The 8 owner-hours a day the event consumes are never charged to the owner-hours authority
   (`extendedSystems.wellbeing.workedHoursToday`), so agritourism stacks on top of a full field day.
2. `MAX_AGRITOURISM_EVENTS` is a lifetime cap of 40 with no pruning and no retirement path; an
   agent hosting 1-2 events a day is locked out with `RECORD_CAP_EXCEEDED` in mid-season.
3. The standing factor is a private duplicate of `communityStandingMultiplier`, reads only
   `neighbours[0]`, and defaults a missing neighbour to standing 100 instead of the published 50.

## Stage documents

| Stage | Document | Status |
|---|---|---|
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | works, partial disclosure |
| 2 Gates | [stage-2-gates.md](stage-2-gates.md) | works |
| 3 Engine-authoritative gross | [stage-3-engine-authoritative-gross.md](stage-3-engine-authoritative-gross.md) | works, private standing formula |
| 4 Separate postings | [stage-4-separate-postings.md](stage-4-separate-postings.md) | posts separately, owner hours not shared |
| 5 Outcome | [stage-5-outcome.md](stage-5-outcome.md) | non-zero cash/NAV/standing, season loop capped |

Findings and exact fixes: [findings-and-fixes.md](findings-and-fixes.md) (2 High, 6 Medium, 4 Low).

## Primary source anchors

- `lat.md/enterprise-economics.md#Diversified enterprises` / `#Ancillary income`
- `lat.md/finance.md#Ledger`
- `lat.md/community-welfare.md#Community standing`
- `src/farmbench/engine/diversified-enterprises.ts#AGRITOURISM_OFFERINGS`, `#hostAgritourism`
- `src/farmbench/engine/non-crop-insurance.ts#encodeNonCropPolicy`, `#decodeNonCropPolicy`
- `src/farmbench/engine/ancillary-income.ts#ownerHourConflict`
- `src/farmbench/tools/registry/diversification.ts#diversificationToolEntries`
