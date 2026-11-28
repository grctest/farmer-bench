# Stage 2 — Purchase and scale gate (`irrigation_controller`)

**Stage verdict:** pass with documented guardrails. Evidence class for every row below: source-verified unless stated.

## Evidence matrix

| Claim | Source symbol | Evidence | Status |
| --- | --- | --- | --- |
| buyAutomationAsset gates and posts once | automation-assets.ts#buyAutomationAsset (lines 142-220) | source-verified | pass |
| SCALE_NOT_MET / RECORD_CAP_EXCEEDED / INSUFFICIENT_FUNDS | automation-assets.ts#buyAutomationAsset | source-verified | pass |
| duplicate refusal mapped to PRECONDITION_FAILED | operations.ts#buy_automation (lines 854-890) | source-verified | pass |
| generator install at purchase | automation-assets.ts#buyAutomationAsset (lines 211-218) | n/a | n/a |

## Complete trace

- **Public tool / schema:** `buy_automation` (operations domain, phase M/A/E), generated closed schema admits `assetKind`, `kind`, `linkedId`. Handler reads `assetKind`/`kind` and `linkedId`. [source-verified]
- **Gate:** duplicate kind/link → `ALREADY_INSTALLED` (tool emits `PRECONDITION_FAILED` with reason); `scaleForAsset < 40 acres` → `SCALE_NOT_MET`; `assets.length >= 20` → `RECORD_CAP_EXCEEDED`; `cashCents < 1,200,000` → `INSUFFICIENT_FUNDS`. Each returns the original state. [source-verified]
- **Mutation:** id `AUTO-ASSET-<n>`, condition 100, installedYearIndex/Day from clock; one ledger post debit `equipment` / credit `cash` for 1,200,000c; cash derived from `accountBalanceCents`. [source-verified]
- **Generator seam:** not applicable to this kind; no install call. [source-verified]
- **Invariant:** `assertStateInvariants` checks cash equals the ledger-derived balance after the tick. [source-verified]

## Evidence accounting

- Source-verified: direct reads of `src/farmbench/**` and `lat.md/**` on the current tree.
- Runtime-probed: none (no dispatcher probe authorized).
- Committed-artifact: `CHANGELOG.md` remediation entries are dated context only.
- Historical: prior audit labels were formed only after this source trace; stale claims are listed in `verification.md`.
