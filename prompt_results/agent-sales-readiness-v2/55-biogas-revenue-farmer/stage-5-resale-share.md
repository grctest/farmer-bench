# Stage 5 — Resale share

Question: is `DIVERSIFIED_RESALE_SHARE` applied to digester disposal in a real
sale?

## Source trace (`source-verified`)

- `DIVERSIFIED_RESALE_SHARE = 0.6` (`src/farmbench/engine/diversified-enterprises.ts`,
  line 295).
- `buildDigester` writes the structure with
  `resaleValueCents: Math.round(capitalCents * DIVERSIFIED_RESALE_SHARE)` (line
  1441) — 1,200,000 for the 2,000,000 digester.
- Disposal proceeds come from `diversifiedDisposalProceedsCents` (line 497),
  which reads the structure's `resaleValueCents` once (no second haircut).
- `sell_structure` (`src/farmbench/tools/registry/structures.ts`, line 219)
  refuses a digester-backed structure through the in-use guard (lines 165–172)
  with `reason: 'structure backs a digester'` and
  `enablingTool: 'retire_enterprise'`.
- `retireDiversifiedEnterprise` (line 1640; tool `retire_enterprise` at
  `src/farmbench/tools/registry/diversification.ts`, line 701) credits cash with
  the proceeds, credits `equipment` with the capital basis, books the
  gain/loss, and pays the 10% decommission liability once behind a
  `decommission-discharge:` key.

## Probe (`runtime-probed`, seed 1)

| Call | Result |
|---|---|
| `build_digester` structure | `resaleValueCents: 1200000` (= 2,000,000 × 0.6) |
| `sell_structure {structureId: 'DIGESTER-0-1'}` | `PRECONDITION_FAILED` `{"reason":"structure backs a digester","enablingTool":"retire_enterprise"}` |
| `retire_enterprise {target: 'digester'}` | `OK` `{retired:1, realizedProceedsCents:1200000, releasedDecommissionLiabilityCents:200000, decommissionCashPaidCents:200000, unpaidDecommissionCents:0}` |
| cash delta on retire | `+1,000,000` (1,200,000 proceeds − 200,000 decommission) |
| NAV delta on retire | `0` (structure −1,200,000, cash +1,000,000, AP −200,000) |

## Verdict

**Works.** `DIVERSIFIED_RESALE_SHARE` is applied on build, the share is the
actual disposal price, the direct `sell_structure` path is correctly refused and
points at the right enabling tool, and the decommission liability is discharged
once. The 40% resale haircut plus the 10% decommission charge is exactly why
the one-season economics are negative (see stage 8).
