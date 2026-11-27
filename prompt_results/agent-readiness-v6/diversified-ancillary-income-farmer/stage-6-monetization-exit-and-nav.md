# Stage 6 — Monetization, exit and NAV

Stage verdict: **Partially functional**.

## Scope

Revenue paths, `retire_enterprise`, structures, decommission/disposal proceeds, obligations, both NAV bases, no cash+receivable double count.

## Evidence matrix

| Gate | Evidence in current source | Class |
|---|---|---|
| Exposed | Revenue paths, `retire_enterprise`, structures, decommission/disposal proceeds, obligations, both NAV bases, no cash+receivable double count. | source-verified |
| Reachable | `retire_enterprise` (diversification.ts:621) with livestock/apiary/energy/digester branches. | source-verified |
| Executed | Valid targets are enumerated in the rejection data; repeated retirement returns `NOT_FOUND`. | source-verified |
| Effective | Digester branch posts disposal proceeds; energy branch pays part of the decommission payable and reports the unpaid remainder. | source-verified |
| Observable/recoverable | Unpaid decommission is reported in the result but not carried as a state liability (F18-01). | source-verified |
| Settled/durable | Cash/other-income post once; land-enterprise payments enter NAV once through cash (source-verified). | source-verified |
| Repeatable/economical | Retire a digester with positive proceeds; assert structure removal, one cash posting and clean NAV. / Retire energy with zero cash; assert the unpaid decommission obligation remains visible (F18-01). | source-verified |

## Complete trace

- **Public tool / action and schema:** Revenue paths, `retire_enterprise`, structures, decommission/disposal proceeds, obligations, both NAV bases, no cash+receivable double count.
- **Registration and availability predicate:** `retire_enterprise` (diversification.ts:621) with livestock/apiary/energy/digester branches.
- **Handler:** Valid targets are enumerated in the rejection data; repeated retirement returns `NOT_FOUND`.
- **Engine mutation:** Digester branch posts disposal proceeds; energy branch pays part of the decommission payable and reports the unpaid remainder.
- **Scheduler / Night caller:** No Night settlement for retirement; it is synchronous.
- **Persisted state and invariants:** `assertDiversifiedState` validates remaining sites/digesters; NAV excludes removed structures.
- **Observation / alert:** Unpaid decommission is reported in the result but not carried as a state liability (F18-01).
- **Ledger / NAV / settlement:** Cash/other-income post once; land-enterprise payments enter NAV once through cash (source-verified).

Exact source symbols: src/farmbench/tools/registry/diversification.ts#diversificationToolEntries; src/farmbench/engine/diversified-enterprises.ts#diversifiedDisposalProceedsCents; src/farmbench/engine/diversified-enterprises.ts#diversifiedDecommissionLiabilityCents; src/farmbench/engine/state/invariants-extra.ts#assertDiversifiedState.

## Positive path

Retire a digester with positive proceeds; assert structure removal, one cash posting and clean NAV.

## Negative / guard path

Retire energy with zero cash; assert the unpaid decommission obligation remains visible (F18-01).

## Findings raised in this stage

none. See `findings-and-fixes.md` for the ranked fix and proposed regression scenarios.

## Evidence caveat

Source-only audit. No dispatcher call, `bun test`, CLI run or live provider was executed; runtime behavior is **not re-probed**. Persona parameters: --seed 1 (persona parameter recorded; dispatcher run NOT executed); ruleset standard; livestock detail herd; opening scenario default/base opening state; horizon 365 days (1460 ticks).
