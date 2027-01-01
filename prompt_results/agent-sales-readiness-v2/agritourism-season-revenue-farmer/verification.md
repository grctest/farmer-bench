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

## Post-implementation verification (2026-12-31)

All commands run against the current tree after the F66 fixes.

| Command | Result |
|---|---|
| `bun test tests/unit/engine/agritourism-sales-fixes.test.ts tests/unit/engine/diversified-enterprises.test.ts` | PASS — 17 pass, 0 fail |
| `bun test tests/unit/engine/v6-diversified-ancillary-fixes.test.ts` | PASS — 15 pass, 0 fail (F18-09 tests updated to the new agritourism phase cap) |
| `bun test tests/unit/engine/p1-enterprise-arbitration.test.ts` | 8 pass, 2 fail (pre-existing unrelated: dominance test `state.programsState?.applications.some` crash and contractor quote weeks length 8 vs 9); the agritourism budget test was updated to the shared 10h budget and passes |
| `SEED=1 bun …/probes/agritourism-probe.ts` | Verified: `OUT_OF_SEASON` carries season window; `INSURANCE_REQUIRED` carries `requiredCents:525000`, `headsRequiringPolicy:20`, `liabilityCentsPerHead:25000`; `HOST_60` pays `revenueCents:108000` vs `labourCostCents:10800`; `agritourismPhase.cents:108000`; `STATUS` adds `agritourism` block; repeat `pricePerHeadCents` is schema-rejected (`VALIDATION_ERROR`) with no state change |
| `SEED=1 bun …/probes/agritourism-probe2.ts` | Verified: `SMALL` pays 7,200 (not truncated to 6,000); `SAME_PHASE_REPEAT` returns `OK` revenue 1,800 (own phase cap); `BIG_AFTERNOON` refuses with `INSURANCE_REQUIRED` and `dailyHeadsTotal:120`; `SCALED` standing 90 pays 5,616; day-301 season boundaries unchanged |
| `SEED=2 bun …/probes/agritourism-probe2.ts` | Verified determinism: identical codes/amounts to `SEED=1` |
| `bunx biome check <8 touched files>` | PASS with 8 pre-existing `noNonNullAssertion` warnings in the test file; no errors |
| `bun run lat check` | 300 pre-existing errors in unrelated files/lat entries; the edited `lat.md/enterprise-economics.md` paragraph introduces no new failure (only pre-existing broken link `MAX_IP_PREMIUM_CENTS_PER_BU` on line 43) |

### Behaviour changes recorded

- Agritourism revenue is now bounded by `AGRITOURISM_PHASE_CAP_CENTS` (120,000c per phase) instead of the shared off-farm `PHASE_CAP_CENTS`; the 4,000,000c season ceiling remains shared.
- `MAX_AGRITOURISM_OWNER_HOURS_PER_DAY` (8h) was removed; `ownerHoursForState`'s 10h shared day budget is the single owner-hour gate.
- `offer_agritourism` accepts optional `neighbourId` and forwards it to the standing delta.
- `hostAgritourism` returns `OK` with `revenueCents: 0` on cap exhaustion (pre-existing F18-09 behaviour preserved) rather than the audit's suggested `CAPACITY_EXCEEDED` refusal.

### Golden / reference artifacts

No golden hashes or reference-year artifacts were regenerated. Tool schema/description changes for `offer_agritourism` and the new `agritourism` status block affect tool-manifest comparisons; `api:manifest` was intentionally not run per task constraints, and any manifest/golden mismatch is attributable solely to the documented new fields.
