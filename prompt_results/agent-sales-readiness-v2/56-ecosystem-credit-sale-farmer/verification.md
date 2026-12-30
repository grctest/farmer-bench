# Verification

Re-verification on 2026-12-30 against the current `src/` and `lat.md/` tree,
with a fixed-seed (`--seed 1`) dispatcher probe.

## Evidence classes

- `source-verified`: file/symbol presence + live caller chain resolved in the
  current tree.
- `runtime-probed`: executed through `createSession` / `invokeTool` with seed
  `1`; output captured in `probes/probe-ecosystem-credit-loop.seed1.out`.

## Source symbol anchors

| Anchor | File | Exported | Live caller chain |
|---|---|---|---|
| `src/farmbench/engine/ecosystem-markets.ts#ecosystemCreditUnits` | yes | yes | `verifyEcosystemCredits`, `verifyEcosystemCreditsForYear` |
| `#verifyEcosystemCredits` | yes | yes | `verifyEcosystemCreditsForYear`, `runner/scripted.ts:720` |
| `#verifyEcosystemCreditsFromState` | yes | yes | `tools/registry/advanced-systems.ts:2359` (`verify_ecosystem_credits`) |
| `#ecosystemCreditPaymentCents` | yes | yes | `verifyEcosystemCredits`, `ecosystemNavCents`, `ecosystemPermanenceClawback` |
| `#ecosystemPermanenceClawback` | yes | yes | `cancelEcosystemEnrollmentRecord`, `ecosystemPendingClawbackCents` |
| `#expireEcosystemRecords` | yes | yes | `expireEcosystemRecordsForState` |
| `#expireEcosystemRecordsForState` | yes | yes | `engine/compliance.ts:346` → `finance/lending-night.ts:167` |
| `#ecosystemNavCents` | yes | yes | `advanced-systems.ts:339`, `ecosystemCreditsNavCents` |
| `#ecosystemCreditsNavCents` | yes | yes | `engine/scoring.ts:307` |
| `#ecosystemSettlementCents` | yes | yes | `settle_ecosystem_credits`, `financial-lifecycle.ts:261`, `observe-views.ts:2709` |
| `#ecosystemPendingClawbackCents` | yes | yes | `advanced-systems.ts:343` |
| `#ecosystemYearsHeld` | yes | yes | `programs.ts:1737` |
| `#cancelEcosystemEnrollmentRecord` | yes | yes | `programs.ts:1738` |
| `src/farmbench/engine/financial-lifecycle.ts` auto-settlement | yes | n/a | `finance/lifecycle-night.ts:35` |
| `src/farmbench/engine/scoring.ts` `ecosystemCredits` bucket | yes | n/a | `computeNav` / `forcedLiquidationBreakdown` / `terminalSettlementPayout` |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | `get_observation` tool |

No named helper in `ecosystem-markets.ts` has zero callers.

## lat.md references consulted

- `lat.md/marketing-channels.md#Ecosystem markets` — resolved
- `lat.md/environmental-systems.md` — resolved
- `lat.md/community-welfare.md` — resolved
- `lat.md/scoring.md#NAV and outcomes` — resolved

## Runtime probe summary (`--seed 1`)

- `enroll_ecosystem_market_season` → `OK`, 5 acres, fee 1,750c, `endsYearIndex: 1`.
- `verify_ecosystem_credits` without evidence → `REJECTED`/`invalid_evidence`.
- retry on the rejected record → `REJECTED`/`record_not_active`.
- verify with a completed `plant` work order + filed log → `OK`, 1.75 credits,
  quote 3,150c.
- `computeNav` → `ecosystemCredits` 3,150 holding / 1,575 forced.
- `settle_ecosystem_credits` → `OK`, cash +3,150, NAV bucket 0; second call →
  `ALREADY_SETTLED`.
- `cancel_ecosystem_enrollment` → `clawbackCents: 6,300`, cash −6,300,
  processor standing 50 → 49.
- last tick of the 365-day season → verified record still `verified`,
  `navEcosystem: 3,150`; auto-settlement only after forcing year 1.
- caller-supplied `priceCents`/`creditPriceCents` → `VALIDATION_ERROR`
  (additional properties); engine quote used.

## Summary

- Source anchors checked: 16
- Missing anchors: 0
- Zero-caller helpers named by the docs: 0
- `lat.md` references unresolved: 0
- Runtime-probed gaps recorded: F1–F5, plus F7 (see `findings-and-fixes.md`)
- Full 365-day tick loop: not executed (operational cap); boundary probed directly
