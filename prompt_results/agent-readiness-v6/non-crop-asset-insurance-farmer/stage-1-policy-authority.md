# Stage 1 — Policy authority

**Gate:** coverage, premium and deductible come from the catalog and state,
never a caller rate.

**Verdict: Pass with disclosure gaps** (`source-verified`).

The non-crop purchase path exists, is provider-visible, is phase-available and
persists a unique policy. The rate is asset-class-derived; the caller `rate`
argument is ignored and echoed. Premium billing is live at the Night settlement
sweep. Two disclosure gaps remain (NCA-06) and the "purchase posts one premium"
sub-gate is satisfied by the due-day Night pass rather than by the purchase call.

## Evidence matrix

| Gate / trace element | Evidence |
|---|---|
| Public tool | `enroll_non_crop_policy`, order 32.1, tool entry `src/farmbench/tools/registry/insurance.ts#insuranceToolEntries` |
| Exact schema (relevant keys) | generated closed migration schema (`additionalProperties:false`): `policy_id` / `policyId` (string), `sumInsuredCents` (number), `deductibleCents` (number), `renewalDay` (number), `carriedCents` (number), `rate` (number), `action` / `verb` (string) |
| Registration / availability | spread into `TOOL_REGISTRY` from `insuranceToolEntries`; `providerVisibleTools()` admits it; no `available` predicate, no `prerequisite`, not a placeholder; phase `M/A/E` |
| Handler | `src/farmbench/tools/registry/insurance.ts` inside `enroll_non_crop_policy` (order 32.1, lines 1502–1652) |
| Asset authority | `hasInsuredAsset` (`src/farmbench/engine/non-crop-insurance.ts:636`) matches a real machine/equipment or structure; unknown ids return `UNKNOWN_ID` |
| Coverage authority | `nonCropAssetValueCents` (`:665`) caps `sumInsuredCents` at the asset value; duplicate policy id returns `ALREADY_FILED` via `findNonCropPolicy` |
| Rate authority | `nonCropRateForAsset` (`:624`) → `nonCropAssetClass` (`:608`) → `NON_CROP_BASE_RATE_PCT` (equipment 2%, structure 1.5%, other 5% fallback). Caller `rate` is ignored and listed in `ignoredArgs` |
| Deductible | caller-supplied term persisted in the policy record; must be `0 <= deductible < sumInsured` |
| Persisted state | `programsState.applications` entry `noncrop_policy:<id>:<sumInsured>:<rate>:<renewalDay>:<deductible>:<carried>:<required>` via `encodeNonCropPolicy` (`:466`); `extendedSystems.nonCropInsurance.policies` count |
| Invariants | `assertProgramsState` (`src/farmbench/engine/state/invariants-extra.ts:2271`) validates unique non-empty application strings and non-negative funds; there is no non-crop-policy-specific invariant (see NCA-10) |
| Night / scheduler caller | `settleDueNonCropPremiums` (`src/farmbench/engine/non-crop-insurance.ts:839`) called from `settlementSweepsNight` (`src/farmbench/engine/finance/lending-night.ts:161`) |
| Premium mutation | on `renewalDay` only, once per crop year: `postLedgerEntry` debits `insurance`, credits `cash`; marker `noncrop_premium_paid:<id>:<year>`; notice `NON_CROP_PREMIUM_DUE` |
| Observation / alert | `get_insurance_status` (`src/farmbench/tools/registry/observe.ts:1263`) decodes every non-crop policy and publishes `active`, `claims`, `basePremiumCents`, `renewalPremiumCents`; `get_upcoming_obligations` publishes `insurance_premium` rows |
| Ledger / NAV | cash is included in `computeNav` (`src/farmbench/engine/scoring.ts:944`); premium posting reduces cash and NAV once |
| Exact source symbols | `src/farmbench/tools/registry/insurance.ts#insuranceToolEntries`, `src/farmbench/engine/non-crop-insurance.ts#encodeNonCropPolicy`, `#nonCropRateForAsset`, `#hasInsuredAsset`, `#nonCropAssetValueCents`, `#nonCropPremiumCents`, `#settleDueNonCropPremiums`, `src/farmbench/engine/finance/lending-night.ts#settlementSweepsNight`, `src/farmbench/engine/scoring.ts#computeNav` |
| Evidence class | `source-verified` (no runtime probe) |

## Trace narrative

1. An agent calls `enroll_non_crop_policy` for the `barn`, `machine_shed`,
   `grain_bin_hopper` or a `starting_fleet` machine on the default opening farm.
2. The handler requires an insurable asset, rejects a duplicate policy id,
   caps the sum insured at the asset's engine value, bounds the deductible,
   and requires `renewalDay` from today through day 365.
3. The rate is not caller-controlled: `rate` is ignored, echoed in
   `ignoredArgs`, and the persisted rate is the asset-class constant.
4. The policy record is encoded as an application marker. The Night sweep
   `settlementSweepsNight` bills the premium on `renewalDay`, using
   `renewalPremiumCents(basePremium, claimCount)` so prior claims uplift the
   next premium (0.15 per claim, capped at 0.60).
5. `get_insurance_status` shows the non-crop policies with active state and
   premium values.

## Gaps and caveats

- **Purchase does not post premium immediately.** The gate "purchase posts one
  premium" is met only at the due day via Night. This is the documented
  design (`insuranceBillingNight` covers crop; non-crop billing lives in the
  settlement sweep), but an agent can buy cover with no immediate cash outflow.
- **Disclosure (NCA-06).** The enrollment response spreads the raw policy record
  (`sumInsuredCents`, `rate`, `renewalDay`, `deductibleCents`, `carriedCents`,
  `requiredCents`) but omits `premiumCents`. The agent must call
  `get_insurance_status` to learn the annual premium.
- **Rate source.** The rate table is an engine constant
  (`NON_CROP_BASE_RATE_PCT`), not a catalog row. It is state-derived and never
  caller-supplied, so the authority rule holds, but calibration provenance is
  source-level rather than catalog-level.
- **No non-crop policy invariant (NCA-10).** A malformed persisted
  `noncrop_policy:` marker could contain negative numeric fields; only
  `assertProgramsState`'s string-uniqueness check runs.

