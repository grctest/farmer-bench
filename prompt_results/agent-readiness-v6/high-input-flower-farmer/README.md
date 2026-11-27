# High-input premium flower farmer (protected, irrigated, contracted stems) — agentic readiness audit (v6)

## Overall verdict

**Not functional.** Capital, climate, irrigation/fertigation, transplants, postharvest lines and specialty contracts are live generic seams, but there is no flower crop id, no flower transplant entry, no premium flower grade table, no flower pollination contract, and no florist contract program. Every paid input reaches real state only for catalog crops; a premium-flower trace stops at a generic crop, greenhouse or apiary path. No runtime success or payback is claimed.

- **Technical support:** Not functional. No flower-specific compatibility, grade, cooler, pollination seam, contract program, or NAV bucket; see Critical HF-01…HF-06.
- **Economic viability:** Not verifiable. No fixed-seed premium flower run; the committed whole-farm baseline is not a protected-flower payback reference and loses money on seed 1 (`README.md:3`, committed-artifact).

## Scope

`prompts/94-high-input-flower-farmer.md` §3 stages 1–8: orientation, transplants, protection and climate, irrigation and fertility, bloom pollination, premium cutting and grading, cooling and florist contracts, profit and payback. Dairy/beef/honey/grain excluded except as paid inputs or apiary placements serving the flower enterprise. Seed 1 (header only, **not executed**), `standard` ruleset (`README.md:13`), default opening (protected/irrigation/apiary seams opt-in), 365-day horizon.

## Method and evidence labels

Prompt read in full; all non-test `lat.md/*.md`, `README.md`, `CHANGELOG.md` read before current `src/`; prior audits consulted afterwards as leads only. Chain: `TOOL_REGISTRY` → schemas/aliases → `availableToolsForState` → validation/normalization → `invokeTool` → handler → engine → scheduler/Night → observation → ledger/NAV → invariants, searching for live callers of every named factor. Labels: **source-verified**, **committed-artifact**, **historical**. **Nothing runtime-probed**; no authorized probe.

## Severity counts

| Critical | High | Medium | Low |
|---:|---:|---:|---:|
| 6 | 1 | 1 | 0 |

## Stage documents

| Stage | Verdict | Document |
|---|---|---|
| 1 Orientation | Partially functional | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 Transplants | Not functional | [stage-2-transplants.md](stage-2-transplants.md) |
| 3 Protection and climate | Partially functional | [stage-3-protection-and-climate.md](stage-3-protection-and-climate.md) |
| 4 Irrigation and fertility | Partially functional | [stage-4-irrigation-and-fertility.md](stage-4-irrigation-and-fertility.md) |
| 5 Bloom pollination | Not functional | [stage-5-bloom-pollination.md](stage-5-bloom-pollination.md) |
| 6 Premium cutting and grading | Not functional | [stage-6-premium-cutting-and-grading.md](stage-6-premium-cutting-and-grading.md) |
| 7 Cooling and florist contracts | Not functional | [stage-7-cooling-and-florist-contracts.md](stage-7-cooling-and-florist-contracts.md) |
| 8 Profit and payback | Not verifiable | [stage-8-profit-and-payback.md](stage-8-profit-and-payback.md) |

## Top open issues

1. **HF-01 (Critical):** no flower crop id (`schemas.ts#CROP_IDS:43`).
2. **HF-02 (Critical):** `TRANSPLANT_CROPS` has only pumpkin/dry_bean/potato/sugar_beet (`transplants.ts:15-45`).
3. **HF-03 (Critical):** no flower pollination seam — `CROP_POLLINATION` has no flower (`bees.ts:509-525`).
4. **HF-04 (Critical):** no premium flower grade table (`postharvest.ts#POSTHARVEST_LINES:29`).
5. **HF-05 (Critical):** no florist contract program (`specialtyMarketToolEntries:368`, `markets.json:3`).
6. **HF-06 (Critical):** no flower cooler asset or premium-cut action.

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
