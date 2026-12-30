# Verification

Re-derived on 2026-12-30 against the current `src/` and `lat.md/` tree, with
fixed-seed dispatcher probes.

## Source symbol anchors

| Anchor | File present | Symbol present | Exported |
|---|---|---|---|
| `src/farmbench/engine/diversified-enterprises.ts#AGRITOURISM_OFFERINGS` | yes | yes | yes |
| `src/farmbench/engine/diversified-enterprises.ts#hostAgritourism` | yes | yes | yes |
| `src/farmbench/engine/non-crop-insurance.ts#encodeNonCropPolicy` | yes | yes | yes |
| `src/farmbench/engine/non-crop-insurance.ts#decodeNonCropPolicy` | yes | yes | yes |
| `src/farmbench/engine/ancillary-income.ts#ownerHourConflict` | yes | yes | yes |
| `src/farmbench/tools/registry/diversification.ts#diversificationToolEntries` | yes | yes | yes |
| `src/farmbench/engine/programs.ts#nonCropCoverageForAgritourism` | yes | yes | yes |
| `src/farmbench/engine/ancillary-income.ts#phaseAncillaryCapCents` | yes | yes | yes |
| `src/farmbench/engine/community.ts#communityStandingMultiplier` | yes | yes | yes |

## Source files cited

- `src/farmbench/engine/diversified-enterprises.ts` — present
- `src/farmbench/engine/non-crop-insurance.ts` — present
- `src/farmbench/engine/ancillary-income.ts` — present
- `src/farmbench/tools/registry/diversification.ts` — present
- `src/farmbench/tools/registry/profit-levers.ts` — present
- `src/farmbench/engine/programs.ts` — present
- `src/farmbench/engine/community.ts` — present
- `src/farmbench/engine/observe.ts` — present
- `src/farmbench/engine/state/invariants-extra.ts` — present

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/enterprise-economics.md#Diversified enterprises` | yes |
| `lat.md/enterprise-economics.md#Upkeep, insurance, and lending` | yes |
| `lat.md/enterprise-economics.md#Ancillary income` | yes |
| `lat.md/finance.md#Ledger` | yes |
| `lat.md/community-welfare.md#Community standing` | yes |

## Runtime probes

| Probe | Command | Evidence class |
|---|---|---|
| `probes/agritourism-probe.ts` | `SEED=1 bun …/probes/agritourism-probe.ts` | `runtime-probed` |
| `probes/agritourism-probe2.ts` | `SEED=1 bun …/probes/agritourism-probe2.ts` | `runtime-probed` |
| `probes/agritourism-probe2.ts` | `SEED=2 bun …/probes/agritourism-probe2.ts` | `runtime-probed` (determinism) |

The probes create a real run with `createRun({ seed })`, position the clock with
`clockAtTick` instead of running a 365-day tick loop, and drive the real
dispatcher (`createSession` / `invokeTool`). One `advance_one_day` transition
was exercised to prove the night pass and day reset do not clear the ancillary
seam.

## Summary

- Anchors checked: 9; missing: 0; unexported: 0.
- lat.md references unresolved: 0.
- Runtime gates confirmed: `OUT_OF_SEASON`, `INSURANCE_REQUIRED`,
  `CAPACITY_EXCEEDED` (offering cap and daily head cap), `PHASE_NOT_ALLOWED`,
  `OK` on a valid in-season insured event.
- Runtime defects confirmed: zero-revenue event → `HARNESS_ERROR` (F66-1);
  ancillary phase cap truncation at 4 heads (F66-2); misleading cap refusal
  payload (F66-4).
- Gaps recorded as blockers to a full-year runtime claim: a 365-day tick loop
  was intentionally not executed (operational cap), so the full-season
  cash/NAV figure is `source-verified` only.
