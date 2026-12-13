# Verification - diversified / ancillary-income farmer

## Fixed setup

Seed `1`, ruleset `realism_v1`, detail `individual`, opening `standard`,
horizon 365 days. No run executed; runtime **not re-probed**.

## Verified in source

| Check | Result |
| --- | --- |
| Diversification tool group | `src/farmbench/tools/registry/diversification.ts:140-760` |
| Orientation readouts | `diversification.ts:424-580`; `observability.ts:1452`; `operations.ts:877` |
| Agritourism gates and postings | `diversified-enterprises.ts:502-636` |
| Non-crop cover for agritourism | `programs.ts#nonCropCoverageForAgritourism`; `non-crop-insurance.ts#policyActive` |
| Energy conversion capital + decommission | `diversified-enterprises.ts:639-801` |
| Energy metered settlement, once key | `diversified-enterprises.ts:855-1026,465-470` |
| Power export canonical/alias | `diversification.ts:97-140,296-328`; `power-system.ts:634-730` |
| Digester build/settle/digestate | `diversified-enterprises.ts:1078-1341,1513-1622` |
| Ancillary caps and offer matching | `ancillary-income.ts`; `finance.ts:2580-3060` |
| Caller-supplied custom-work costs (DI-01) | `finance.ts:2755-2760,2920-2960` |
| Owner-hour constant and missing seam (DI-02) | `finance.ts:167,2774-2786`; `perennial-blocks.ts:43-90` |
| Retirement discharge and residual (F18-01) | `diversified-enterprises.ts:1369-1510` |
| Land-enterprise clawback settlement | `land-enterprises.ts:348-431` |
| NAV structure/liability buckets | `scoring.ts:805-840,1085-1120` |
| Diversified invariants | `state/invariants-extra.ts#assertDiversifiedState` |

## Not verified

- No dispatcher probe or 365-day run.
- No agritourism event, energy conversion, settlement, digester or custom-work settlement was executed.
- Whether the combined enterprises are profitable in one season.
- Weather-derived metered kWh under a real seed.

## Environment limitations

- `lat` CLI not on `PATH`; docs read directly.
- Batch rules forbid the test suite and check chain.

## Evidence summary

Strongest: once-keyed energy/biogas settlement and the canonical/alias export
pair. Weakest: custom-work cost authority (DI-01) and owner-hour accounting
(DI-02).
