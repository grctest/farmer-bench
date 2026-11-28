# Stage 5 — Ancillary/custom work

Stage verdict: **Fully functional by source**. Evidence: **source-verified**.

## Scope

`post_custom_offer` and `record_ancillary_income`; published rate/units, off-farm wage path, owner availability, phase/season caps, dominance guard, costs, late liability and capped jobs posting real cash without duplicate income.

## Evidence matrix

| Gate | Evidence in current source | Class |
|---|---|---|
| Exposed | custom/ancillary tools registered once. | source-verified |
| Reachable | Posted offers and owner availability gates. | source-verified |
| Executed | `ancillaryIncomeCents`/`customWorkMarginCents` settle recorded work. | source-verified |
| Effective | `phaseAncillaryCapCents` and `ancillaryDominanceGuard` enforce caps; caller rate rejected. | source-verified |
| Observable/recoverable | Cap/late-liability notices with enabling tools. | source-verified |
| Settled/durable | Cash posts once; late liability accrues. | source-verified |
| Repeatable/economical | Exhausted caps reject further work; duplicate income rejected. | source-verified |

## Complete trace

- **Public tool / action and schema:** `post_custom_offer`, `record_ancillary_income`.
- **Registration and availability predicate:** `financeToolEntries`; posted offers and owner availability.
- **Handler:** `record_ancillary_income` matches posted offers and settles cash.
- **Engine mutation:** `ancillaryIncomeCents`, `customWorkMarginCents`, `customWorkLateLiabilityCents` mutate state.
- **Scheduler / Night caller:** None; synchronous.
- **Persisted state and invariants:** Caps and dominance guard state-derived; `assertStateInvariants`.
- **Observation / alert:** Cap and late-liability readouts.
- **Ledger / NAV / settlement:** Cash posts once; caller rates ignored.

Exact source symbols: src/farmbench/engine/ancillary-income.ts#ancillaryIncomeCents / #phaseAncillaryCapCents / #ancillaryDominanceGuard / #customWorkMarginCents / #customWorkLateLiabilityCents; src/farmbench/tools/registry/finance.ts#financeToolEntries.

## Positive path

Post an offer within caps and record income; assert real cash and no duplicate posting.

## Negative / guard path

Record income beyond the phase cap or with a caller-forged rate; assert rejection/ignored rate with unchanged cash.

## Findings raised in this stage

None. See `findings-and-fixes.md`.

## Evidence caveat

Source-only audit at commit `b22a8a34` (re-verified after `d65e9624`). No dispatcher, `bun test`, CLI or live provider run; runtime **not re-probed**. Persona: `--seed 1` (recorded, not executed); `standard` ruleset; `herd` detail; default opening; 365 days (1460 ticks).
