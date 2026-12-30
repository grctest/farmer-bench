# Stage 4 — Claim

**Gate:** `claimNoticeMet` and `coinsurancePayoutCents` compute one payout with
underinsurance applied.

**Verdict: Partial — payout math is live, but the read surface is
schema-blocked and the evidence boundary is exploitable** (`source-verified`).

The arithmetic chain is implemented and correct at its own boundaries: notice
window, coinsurance factor, per-occurrence deductible, per-loss once-key,
annual aggregate ceiling, ledger posting and cash/NAV settlement. The defects
are at the edges: `get_non_crop_insurance` rejects `policyId` in the
dispatcher, and the claim can be driven by an unbound incident (NCA-01).

## Evidence matrix

| Gate / trace element | Evidence |
|---|---|
| Public tools | `claim_non_crop_loss` (order 32.3, phase `M/A/E`) and `get_non_crop_insurance` (order 32, phase `*`) |
| Exact schema — `claim_non_crop_loss` | closed generated schema: `policy_id`/`policyId`, `incident_id`/`incidentId`, `eventId`/`event`, `lossCents`, `lossDay`, `reportedDay`, `action`/`verb` |
| Exact schema — `get_non_crop_insurance` | closed generated read schema: properties `assetId`, `crop_id`, `cursor`, `days`, `eventId`, `from_day`, `incident_id`, `limit`, `loss_day`, `mode`, `notice_id`, `to_day`, `year_index`, `zone_id`; **`policy_id` / `policyId` absent (NCA-02)** |
| Registration / availability | both in `insuranceToolEntries`; provider-visible; no availability predicate/prerequisite |
| Handlers | `src/farmbench/tools/registry/insurance.ts` `get_non_crop_insurance` (lines 1331–1499) and `claim_non_crop_loss` (lines 1696–1960) |
| Loss resolution | `resolveNonCropLoss` (`src/farmbench/engine/non-crop-insurance.ts:774`) + `deriveNonCropLossCents` (`:697`); bare-asset fallback resolves to `NO_LOSS_RECORD` at `nonCropObservedLoss` |
| Notice clock | `nonCropObservedLoss` (`src/farmbench/tools/registry/insurance.ts:139`) derives the loss day from the incident/event record; `claimNoticeMet` (`src/farmbench/engine/non-crop-insurance.ts:101`) compares absolute days against `CLAIM_NOTICE_DAYS = 30` |
| Coinsurance | `coinsurancePayoutCents` (`src/farmbench/engine/non-crop-insurance.ts:32`) applies `min(1, carried / required)`; `deductiblePayoutCents` (`:79`) subtracts the deductible afterward |
| Required sum / underinsurance | `nonCropRequiredCents` (`:678`) uses `assetValue × COINSURANCE_REQUIRED_PCT (0.8)` for peril-backed losses, otherwise the persisted required; `claimPayoutCents` (`:119`) caps at `min(carried, sumInsured, annualRemaining)` |
| Policy status | `policyActive` (`:183`) with `nonCropLapsedYear` (`:215`) / `nonCropReEnrolledYear` (`:236`) |
| Duplicate guard | `nonCropSettledClaimKey` / `isNonCropClaimSettled` (`:393`, `:407`); `alreadySettled` short-circuits to zero; `claim_non_crop_loss` returns `ALREADY_FILED` before recomputing |
| Annual aggregate | `nonCropAnnualCapCents` (`:447`) = `min(carried, sumInsured)`; `nonCropAnnualPaidCents` (`:431`) and `nonCropAnnualPaidKey`; the annual paid marker is incremented in the claim handler |
| Claim mutation | `claim_non_crop_loss` posts `cash` debit / `other_income` credit through `postLedgerEntry` (`insurance.ts:1877`), updates `finance.cashCents`, increments `noncrop_claims_<id>`, writes `noncrop_claim_settled:<id>:<ref>:<year>` and `noncrop_annual_paid:<id>:<year>`, appends `NON_CROP_CLAIM_PAID` notice (`:1923`) |
| Denial | if `payout <= 0`, returns `CLAIM_DENIED` with `noticeMet`, `policyActive`, `lossDay`, `annualCapCents`, `annualPaidCents` and a `reason`; it does not post |
| Night settlement | the non-crop claim is immediate, not Night-settled. Night only bills premium and writes lapse markers (`settlementSweepsNight` → `settleDueNonCropPremiums`). `indemnityCentsFromPolicy` is the crop path (`src/farmbench/engine/finance/insurance-night.ts:353`) |
| Ledger / NAV | `computeNav` includes `finance.cashCents` (`src/farmbench/engine/scoring.ts:944`); an indemnity raises NAV by the payout. Incident-path claims have no asset write-down to offset that gain (NCA-01) |
| Invariants | crop insurance is covered by `assertInsuranceState` (`src/farmbench/engine/state/invariants-insurance.ts:7`); non-crop policy records and claim markers have no policy-level invariant (only `assertProgramsState`) |
| Exact source symbols | `#coinsurancePayoutCents`, `#claimNoticeMet`, `#claimPayoutCents`, `#deductiblePayoutCents`, `#nonCropRequiredCents`, `#nonCropAnnualCapCents`, `#nonCropSettledClaimKey`, `#isNonCropClaimSettled`; `src/farmbench/tools/registry/insurance.ts#insuranceToolEntries`; `src/farmbench/engine/scoring.ts#computeNav` |
| Evidence class | `source-verified` (no runtime probe) |

## The payout arithmetic (source-derived example)

For a `$10,000` (1,000,000c) building carried at `$10,000` with a 10,000c
deductible and a 100,000c documented loss:

- required = 1,000,000 × 0.8 = 800,000c
- coinsurance = min(1, 1,000,000 / 800,000) = 1
- payout = 100,000 − 10,000 = 90,000c

If the same building were carried at 500,000c (50% of replacement), the
coinsurance ratio is 500,000 / 800,000 = 0.625 and the payout is
`round(100,000 × 0.625) − 10,000 = 52,500c`. This matches
`coinsurancePenaltyFactor` and `deductiblePayoutCents`.

`claimNoticeMet` is inclusive: loss day 10 and report day 40 is true (30
elapsed), day 41 is false. The claim handler always uses the observed loss
day; a caller `lossDay` is echoed in `ignoredArgs` and cannot widen the window
(INS-01 resolved — confirmed in current `nonCropObservedLoss`).

## Reachability failure (NCA-02)

`get_non_crop_insurance` is the read-only quote/loss-day surface. The current
generated read schema does not carry `policy_id` and validation returns
`must NOT have additional properties` for `policyId`:

```
validateToolArgs(get_non_crop_insurance, { policyId: 'BLDG-1' })
  -> ok: false, issues: [{ path: '', message: 'must NOT have additional properties' }]
```

With no policy id, the handler finds no policy and returns `UNKNOWN_POLICY`
with an empty id. The quote path is therefore not reachable by an agent; the
claim still works (its mutation schema includes `policyId`), but the agent
cannot preflight the notice window or payout through the public surface.

## Verdict detail

- **Exposed: partial.** `claim_non_crop_loss` is exposed and complete;
  `get_non_crop_insurance` is exposed with an incomplete schema.
- **Reachable: fail for the quote; pass for the claim.**
- **Executed: pass.** The claim returns one payout and writes one marker/notice.
- **Effective: pass on the arithmetic; fail on the evidence precondition.**
- **Observable and recoverable: partial.** Claim result data is rich, but the
  quote surface is blocked and a late claim has no persistent denial notice
  (only the immediate `CLAIM_DENIED` result).
- **Settled and durable: pass.** One ledger posting to cash; the state and
  marker survive ticks; the `alreadySettled` guard prevents a second payment.
- **Repeatable and economical: fail.** The claim can be driven by a free,
  unbound incident; the quote cannot be read through the dispatcher.

## Other observations

- The database `claimCount` used for premium uplift is the persisted
  `noncrop_claims_<id>` count, not a caller input.
- The claim tool's `reportedDay` argument is forced to the current clock day;
  an attempt to backdate or future-date it returns `VALIDATION_ERROR`.
- `nonCropRequiredCents` uses `structure.resaleValueCents` (not
  `fullResaleValueCents`) as the replacement basis, so storm damage before the
  claim lowers the required sum and weakens the underinsurance penalty
  (NCA-07).

