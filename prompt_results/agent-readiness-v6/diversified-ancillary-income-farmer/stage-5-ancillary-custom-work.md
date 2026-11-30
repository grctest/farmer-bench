# Stage 5 — Ancillary / custom work

Audit frame: `--seed 1` (recorded, not executed) · `standard` · default opening · 365 days. Evidence **source-verified** unless labelled; runtime not re-probed.

Stage verdict: **Fully functional by source**.

## Scope

`post_custom_offer`, `record_ancillary_income`; published rate/units, off-farm wage path, owner availability, phase/season caps, dominance guard, costs, late liability, capped jobs posting real cash without duplicate income.

## Evidence matrix

| Gate | Current-source evidence | Exact source symbol | Class | Verdict |
|---|---|---|---|---|
| Exposed | Ancillary/custom tools registered once with rate/unit args. | `src/farmbench/tools/registry/finance.ts#financeToolEntries`; `custom-job-market.ts` | source-verified | Pass |
| Reachable | Published offer matching and owner availability gates. | `ancillary-income.ts#ancillaryIncomeCents`; `custom-job-market.ts` | source-verified | Pass |
| Executed | Handler records income against a posted offer/cap and posts cash. | `ancillary-income.ts#ancillaryIncomeCents`; `ledger.ts#postLedgerEntry` | source-verified | Pass |
| Effective | Phase caps and dominance guard change accepted income; late liability is real. | `ancillary-income.ts#phaseAncillaryCapCents` / `#ancillaryDominanceGuard` / `#customWorkMarginCents` / `#customWorkLateLiabilityCents` | source-verified | Pass |
| Observable / recoverable | Cap exhaustion and dominance rejection are typed. | `registry/finance.ts` handler | source-verified | Pass |
| Settled / durable | Cash posted once per accepted job; caps persist. | `state/invariants.ts#assertStateInvariants` | source-verified | Pass |
| Repeatable / economical | Second job cycle structurally available; margin not probed. | README.md | committed-artifact | Not verifiable |

## Complete trace

- **Public tool / action and schema:** `post_custom_offer`, `record_ancillary_income`.
- **Registration / availability predicate:** offer published; owner available; cap headroom.
- **Handler:** matches offer, applies cap/dominance guard, posts cash and late liability.
- **Engine mutation:** ancillary records and ledger/cash persisted.
- **Scheduler / Night caller:** none (synchronous).
- **Persisted state / invariants:** caps and counts bounded.
- **Observation / alert:** typed rejection codes.
- **Ledger / NAV / settlement:** cash posted once; liability in NAV.

## Positive path

Post a published offer and record income within cap; assert cash and no duplicate posting.

## Negative / guard path

Exceed cap or dominance guard; assert typed rejection with unchanged cash.

## Findings raised in this stage

None. See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence caveat

Source-only at `b170effb`; runtime **not re-probed**.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional in current source (no open finding maps to this stage). Current relevant symbols: `src/farmbench/engine/diversified-enterprises.ts#DIGESTATE_HANDLING_COST_CENTS_PER_KG`, `src/farmbench/engine/power-system.ts#GENERATOR_REGISTRATION_KW`, `src/farmbench/engine/power-system.ts#GENERATOR_REGISTRATION_FUEL_L`. Historical stage analysis above is retained; no runtime probe was run.
