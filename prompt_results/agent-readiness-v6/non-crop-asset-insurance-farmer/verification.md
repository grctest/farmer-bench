# Verification

Static source verification on 2026-12-28 against the current `src/` and
`lat.md/` tree. No runtime probe was run; `bun test` and the check chain were
not run. Every check below is `source-verified`.

## Audit run configuration

- Seed: `non-crop-asset-insurance-farmer-2026`
- Ruleset: `realism_v1`
- Opening scenario: default catalog opening farm (`buildStartingState`)
- Horizon: 365 days, 4 phases/day, 1,460 ticks
- Runtime probe: **not performed** (no operator authorization)

## Files read from design

`README.md`, `CHANGELOG.md`, and the non-test Markdown under `lat.md/`,
with focus on:

- `lat.md/information-programs.md#Insurance`
- `lat.md/enterprise-economics.md#Upkeep, insurance, and lending`
- `lat.md/finance.md#Night settlement`
- `lat.md/events-markets.md#Events`
- `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`
- `lat.md/invariants.md`, `lat.md/scoring.md`, `lat.md/tool-domains.md`,
  `lat.md/state-model.md`, `lat.md/state-seams.md`, `lat.md/event`-related
  sections

## Source symbol anchors

| Anchor | File present | Symbol present | Exported | Production callers | Evidence |
|---|---|---|---|---|---|
| `src/farmbench/engine/non-crop-insurance.ts#coinsurancePayoutCents` | yes | yes | yes | `get_non_crop_insurance` / `claim_non_crop_loss` handlers via `claimPayoutCents` / `deductiblePayoutCents` | source-verified |
| `src/farmbench/engine/non-crop-insurance.ts#claimNoticeMet` | yes | yes | yes | `nonCropObservedLoss` (`tools/registry/insurance.ts:174`) | source-verified |
| `src/farmbench/engine/non-crop-insurance.ts#underwriterInspection` | yes | yes | yes | **none** (public barrel and tests only) | source-verified |
| `src/farmbench/engine/non-crop-insurance.ts#nonCropLapsedYear` | yes | yes | yes | `policyActive` call sites in `tools/registry/insurance.ts`, `tools/registry/observe.ts`, `engine/observe-alerts.ts` | source-verified |
| `src/farmbench/tools/registry/insurance.ts#insuranceToolEntries` | yes | yes | yes | `TOOL_REGISTRY` construction in `src/farmbench/tools/registry.ts` | source-verified |
| `src/farmbench/engine/scoring.ts#computeNav` | yes | yes | yes | scoring / runner / lender callers | source-verified |
| `src/farmbench/engine/insurance-engine.ts#indemnityCentsFromPolicy` | yes | yes | yes | `src/farmbench/engine/finance/insurance-night.ts:353` (current line; prior note said 268) | source-verified |
| `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE` | yes | yes | yes | `src/farmbench/engine/reputation.ts:90–95` | source-verified |

## Engine helper caller check (non-crop)

| Symbol | Production caller | Result |
|---|---|---|
| `inspectNonCropPolicy` | none | **INS-02 open** |
| `nonCropInspectionKey` | none | **INS-02 open** |
| `underwriterInspection` | none | **INS-02 open** |
| `nonCropLapsedYear` | claim, quote, status, obligation/alerts | live |
| `nonCropReEnrolledDay` | claim, quote, status, billing, alerts | live |
| `nonCropPolicyStatus` | none (public barrel only) | dead helper (NCA-10) |
| `assetCovered` | none (public barrel only) | dead helper (NCA-10) |
| `deriveNonCropLossCents` | `resolveNonCropLoss` in both claim and quote | live |
| `settleDueNonCropPremiums` | `settlementSweepsNight` in `src/farmbench/engine/finance/lending-night.ts:161` | live |

## Provider-surface schema checks

Exact schemas were inspected with the read-only schema exporters (no state
mutation, no dispatcher session started).

### `get_non_crop_insurance` (phase `*`)

Exported properties:

`assetId`, `crop_id`, `cursor`, `days`, `eventId`, `from_day`, `incident_id`,
`limit`, `loss_day`, `mode`, `notice_id`, `to_day`, `year_index`, `zone_id`

Missing: `policy_id` / `policyId` (and `lossCents`). Validation check:

```
validateToolArgs(get_non_crop_insurance, { policyId: 'BLDG-1' })
  -> ok: false, issues: [{ path: '', message: 'must NOT have additional properties' }]
validateToolArgs(get_non_crop_insurance, {})
  -> ok: true
```

The handler then returns `UNKNOWN_POLICY` with an empty policy id. This is the
basis of **NCA-02**.

### `enroll_non_crop_policy` (phase `M/A/E`)

Generated closed mutation schema with `additionalProperties: false`; relevant
keys present: `policy_id`, `policyId`, `sumInsuredCents`, `deductibleCents`,
`renewalDay`, `carriedCents`, `rate`, `action`, `verb`.

```
validateToolArgs(enroll_non_crop_policy, { policyId: 'BLDG-1' }) -> ok: true
```

### `renew_non_crop_policy` (phase `M/A/E`)

Relevant keys: `policy_id`, `policyId`, `action`, `verb`. Validation with
`policyId` is `ok: true`.

### `claim_non_crop_loss` (phase `M/A/E`)

Relevant keys: `policy_id`, `policyId`, `incident_id`, `incidentId`, `eventId`,
`event`, `lossCents`, `lossDay`, `reportedDay`, `action`, `verb`. Validation
with `policyId` is `ok: true`.

## Registration and availability

All four non-crop tools are in `insuranceToolEntries`, spread into
`TOOL_REGISTRY`, admitted by `providerVisibleTools()` (no placeholder or
`agentSafe: false`), and have no `available` predicate or prerequisite in
`availableToolsForState`. `get_non_crop_insurance` is `'*'`; the other three
are `'M/A/E'`.

## Design references

| Reference | Resolved | Notes |
|---|---|---|
| `lat.md/tool-catalog.md` | yes | no non-crop tool names documented (NCA-08) |
| `lat.md/tool-plumbing.md` | yes | |
| `lat.md/tools.md` | yes | |
| `lat.md/information-programs.md#Insurance` | yes | names the helpers, not the four tools |
| `lat.md/enterprise-economics.md#Upkeep, insurance, and lending` | yes | |
| `lat.md/finance.md#Night settlement` | yes | premium billing is in the Night sweep |
| `lat.md/events-markets.md#Events` | yes | |
| `lat.md/tool-catalog.md#Insurance, leases, and programs` | yes | |

## Prior notes reconciliation

- **INS-01 resolved (confirmed).** `get_non_crop_insurance` now derives the
  notice clock from `nonCropObservedLoss`, echoes the caller `lossDay`, and
  `lossDay` is in `ignoredArgs` when supplied.
- **INS-02 still open (confirmed).** `underwriterInspection` / `inspectNonCropPolicy`
  remain reachable only from tests and the public barrel.
- **`indemnityCentsFromPolicy` live Night caller** confirmed at
  `src/farmbench/engine/finance/insurance-night.ts:353` (the prior note's line
  268 is stale; the symbol is live).

## Committed-artifact notes (not run)

Several committed tests call the non-crop handlers directly rather than through
`validateToolArgs` and/or rely on an older loss model:

- `tests/unit/engine/enh-noncrop-insurance.test.ts` calls handlers directly and
  appends hand-built incidents.
- `tests/unit/engine/insurance-night-wiring.test.ts` invokes claims with
  `lossCents` and no incident/event; under current `nonCropObservedLoss` that
  path returns `NO_LOSS_RECORD`, so those expectations are stale relative to
  current source.
- `tests/unit/entity-readiness/contractors-insurance-adjuster.test.ts` also
  calls handlers directly and tests a lapsed-year claim without evidenced loss.
- `tests/helper-wiring.test.ts` confirms `inspectNonCropPolicy` is tested in
  isolation but not wired to a tool.

These are recorded as `committed-artifact`, not as proof of current runtime
behavior. No test was run in this pass.

## Summary

- Prompt anchors checked: 8; missing: 0.
- Non-crop tool schemas inspected: 4; one blocked (`get_non_crop_insurance`).
- Dead non-crop helper confirmed: `inspectNonCropPolicy` / `underwriterInspection`
  / `nonCropInspectionKey` (INS-02); plus `nonCropPolicyStatus` / `assetCovered`
  (NCA-10).
- Runtime behavior: **not re-probed**.


---

# Post-remediation verification (2026-12-31)

Narrow, targeted verification only: no full suite, no build, no golden
regeneration. Every test command ran under `timeout 180`.

## Exact commands and results

| Command | Result |
|---|---|
| `timeout 180 bun test tests/unit/engine/noncrop-agent-readiness-v6.test.ts` | 19 pass / 0 fail |
| `timeout 180 bun test tests/unit/engine/enh-noncrop-insurance.test.ts tests/unit/engine/insurance-rf17-loss-derivation.test.ts` | 10 pass / 0 fail |
| `timeout 180 bun test tests/unit/engine/insurance-night-wiring.test.ts -t "non-crop asset-policy"` | 5 pass / 0 fail |
| `timeout 180 bun test tests/unit/entity-readiness/contractors-insurance-adjuster.test.ts` | 21 pass / 0 fail |
| `timeout 180 bun test tests/unit/engine/enh-slice-08.test.ts -t "non-crop"` | 3 pass / 0 fail |
| `timeout 180 bun test tests/unit/engine/enh-slice-08b.test.ts` | 3 pass / 5 fail (only unrelated pre-existing `INVALID_ACRES` crop tests fail; both non-crop coinsurance cases pass) |
| `timeout 180 bun test tests/unit/engine/insurance-readiness-fixes.test.ts` | 8 pass / 1 fail (unrelated pre-existing RF-5 `CLAIM_LATE`; non-crop cases pass) |
| `timeout 180 bun test tests/unit/tools/tier0-economic-exploits.test.ts -t "non-crop quote"` | 2 pass / 0 fail |
| `timeout 180 bun test tests/unit/engine/event-cycle-integration.test.ts` | 9 pass / 0 fail |
| `timeout 180 bun test tests/unit/engine/credit-insurance-specialty-contracts.test.ts` | 16 pass / 0 fail |
| `timeout 120 bunx biome check <all touched source/test files>` | no errors; warnings only |
| `timeout 180 bunx lat check` | new test `@lat` reference resolved; no new doc errors |

## Schema re-check

The post-remediation `get_non_crop_insurance` exported read schema now carries
`policy_id` (and the required `policyId`/`policy_id` `allOf` alternatives).
`validateToolArgs(tool, {})` is `ok: false`; both
`{ policy_id: 'BLDG-1' }` and `{ policyId: 'BLDG-1' }` are `ok: true` (see the
NCA-02 test in `noncrop-agent-readiness-v6.test.ts`).

## New/updated regression tests

- `tests/unit/engine/noncrop-agent-readiness-v6.test.ts` (new; 19 tests):
  NCA-01, NCA-02, NCA-03, INS-02, NCA-04, NCA-05, NCA-06, NCA-07, NCA-09,
  NCA-10.
- Updated stale non-crop fixtures to the corrected evidence contract:
  `enh-noncrop-insurance`, `insurance-rf17-loss-derivation`,
  `insurance-night-wiring`, `contractors-insurance-adjuster`,
  `enh-slice-08`, `enh-slice-08b`, `insurance-readiness-fixes`,
  `tier0-economic-exploits`, `registry-inventory`.

## Known unrelated pre-existing failures observed (not in scope)

- `insurance-night-wiring.test.ts`: two insurance-appeal tests fail at
  `enroll_insurance` with `INVALID_ACRES` (changed crop enrollment authority).
- `insurance-readiness-fixes.test.ts`: RF-5 "crop-loss reports apply the Dec 10
  hard cutoff" returns `CLAIM_LATE`.
- `enh-slice-08.test.ts` / `enh-slice-08b.test.ts`: crop cases fail with
  `INVALID_ACRES`.
- `enh-slice-14b.test.ts`: perennial strawberry hint expectation.
- `tier0-economic-exploits.test.ts`: unrelated crop/processor cases.
- `p1-enterprise-arbitration.test.ts`: two unrelated cases.

None of these touch the non-crop tool surface or the files listed in this
report's remediation.
