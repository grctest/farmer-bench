# Stage 5 - Outcome: what posts, what repeats, what breaks

Lens question: *does a fixed-seed year show one real cash posting and no duplicate claim?*

## What the docs say

- `lat.md/finance.md#Ledger`: every money movement is a balanced posting; "claims dedupe through `preventedPlantingPaidKey` and the non-crop already-settled guard."
- `lat.md/finance-night.md#Insurance and payroll`: premiums bill nightly; settlement is the day-365 crop indemnity path.
- `lat.md/scoring.md#NAV and outcomes`: cash and liabilities are projections of posted ledger entries.

## The live code path

- Premium: `src/farmbench/engine/finance/lending-night.ts#settlementSweepsNight` (114) calls `non-crop-insurance.ts#settleDueNonCropPremiums` (762-859), inside the Night composer (`finance-system.ts` 183). It posts one `insurance`/`cash` entry per policy-year on the renewal day and stamps `noncrop_premium_paid:<id>:<year>`; it also stamps `noncrop_lapsed:<id>:<year>` when `policyActive` is false.
- Claim: `src/farmbench/tools/registry/insurance.ts#claim_non_crop_loss` (1439-1680) posts one `cash` debit / `other_income` credit (1608-1624), writes `noncrop_claims_<id>` and `noncrop_claim_settled:<id>:<reference>:<year>` (1638-1645), and emits `NON_CROP_CLAIM_PAID` (1646-1656).
- Re-enrol: `#renew_non_crop_policy` (1401-1437) appends `noncrop_reenroll:<id>:<year>:<day>` (1419-1427).
- There is **no** non-crop settlement in `finance/insurance-night.ts#insuranceSettlementNight` (178-455); it iterates only `state.insurance.policies` (crop).

## What works

- **One balanced posting per accepted claim**, with `finance.cashCents` re-derived from the ledger balance (`accountBalanceCents(ledger, 'cash')`, 1636).
- **Exact replay is refused**: the settled key is checked before payout (1552-1564); probed at seed 1, a replay returned `ALREADY_FILED` and no cash moved.
- **Premium billing is once per policy-year** through the paid marker (776-777), and the claim count raises the next renewal premium (`renewalPremiumCents`, 244-259, 15% per claim capped at 60%).
- **A lapse blocks claims** until re-enrolment (`policyActive`, 164-193): a lapsed policy's claim payout is zero and the tool returns `CLAIM_DENIED` with `reason: 'policy lapsed; re-enrol before claiming'`.
- **The claim is a real posting, not a notice**: cash, the ledger and `other_income` all move; it is not a "notice-only" result.

## What is broken or missing

**H - a same-day repeat of `renew_non_crop_policy` corrupts state.**
The handler appends an identical application string with no dedupe (1419-1427). `state/invariants-extra.ts#assertProgramsState` (1970+) rejects duplicate application strings, and the hub calls it (`state/invariants.ts` 153). Probed at seed 1: two identical renew calls both returned `OK`, then `assertStateInvariants` threw `TypeError: program application noncrop_reenroll:utility_tractor_75:0:1 is invalid`. A retry in a later round (new idempotency key) is enough to crash the next Night/snapshot commit. The same unbounded append grows `applications` on every successful renew.

**M - there is no aggregate limit and no year-end audit.**
`sumInsuredCents` is per claim (`claimPayoutCents` 138-141), and the settled key is per reference, so one policy can pay the cap again for each incident (and again across a year boundary for a late-December incident). The crop path has `insuranceSettlementNight` with planted-acre fraud checks; the non-crop path has no settlement pass, no aggregate, and no audit of policy vs asset.

**M - premiums are back-loaded and avoidable.**
The default renewal day is 365, so the premium posts on the final night - after any claim. For a policy that is already lapsed when its renewal day arrives, re-enrolling afterwards avoids that year's premium entirely: `settleDueNonCropPremiums` skips the billing because `policyActive` was false on the renewal day, and `renew_non_crop_policy` charges nothing (see also stage 1/3). Fixed-input probe: `policyActive(100, 101)` = `false` (the day after renewal), `policyActive(100, 100)` = `true`, `policyActive(100, 1)` = `true` on day 1 of the next year without year context, and `policyActive(100, 101, 90)` = `true` after a re-enrol.

**M - no fixed-seed season exercises the loop end to end.**
No scripted driver or reference-year scenario claims a non-crop loss. The only non-crop action in the shipped drivers is enrollment in `risk_first_insurance` (`runner/lifecycle-drivers.ts` 1081-1086), and the `risk-first` persona only checks that a policy exists (`runner/personas.ts` 255-270). The committed reference year is the scripted crop/layer driver. So there is no deterministic artifact proving the claim loop; this audit's opening-state probes are the only execution evidence, and a full 365-day claim run was not performed.

**L - the non-crop premium has no `onceKey` on its ledger posting.**
`settleDueNonCropPremiums` relies only on the applications marker (815-841). That is safe while the marker and posting commit atomically in one state, but it is weaker than the journal-level once-key discipline used elsewhere (`ledger.ts#postOnceKeyedLedgerEntry`, cited in `machinery-labor.md#Fuel and logistics`).

**L - the observation does not show the non-crop book.**
`get_insurance_status` is the only read of the non-crop policies; the compact observation's insurance slice covers crop policies, and no alert names `claim_non_crop_loss`.

## Fixed-seed evidence (seed 1, opening state, no ticks)

| Probe | Result |
|---|---|
| enroll + claim on a `barn_fire` incident | `OK`, 45,000c posted, cash +45,000c |
| replay | `ALREADY_FILED`, no cash move |
| two policies, one incident | 45,000c each |
| sell insured machine, then claim | 45,000c |
| renew twice on one day | both `OK`, then invariant `TypeError` |

## Fixes

- Make `renew_non_crop_policy` idempotent per year/day (skip or update an existing `noncrop_reenroll:<id>:<year>:<day>` marker), and cap/replace old markers instead of appending.
- Add an annual aggregate (e.g. `annualLimitCents` on `NonCropPolicyRecord`, default `carriedCents`) tracked in `programsState.funds`, checked before payout.
- Bill the premium at enrollment (pro-rata) or accrue it before any claim; do not let a post-renewal re-enrol skip it.
- Add a non-crop branch to the year-end settlement/audit (asset presence, premium paid, claim vs recorded damage) or state explicitly in the docs that non-crop claims are tool-only.
- Add a scripted non-crop claim scenario to the reference year so the loop has committed runtime evidence.
