# The non-crop-asset-insurance farmer

Audit of FarmBench agentic readiness for the narrow production strategy in
`prompts/scenario-prompts/115-non-crop-asset-insurance-farmer.md`: an agent
insures buildings and machinery under a non-crop policy, then tests premium,
coinsurance, notice, inspection and lapse on an actual asset loss.

Originally audited from source on 2026-12-28. Remediated and verified on
2026-12-31; source, tests, `lat.md/` docs and this report folder were updated.

## Overall verdict

**Agent-ready for this strategy — all open findings implemented and verified.**

The premium/coinsurance/notice arithmetic, the inspection gate, evidence-bound
losses, the quote read surface and the recurrence/lapse invariants are now a
safe, closed loop:

- **INS-02 (High, resolved)** — `inspect_non_crop_policy` is a provider-visible
  `M/A/E` tool. It persists `noncrop_inspection:<policy>:<year>`, applies
  `premiumUpliftPct` to the renewal premium billed by Night, exposes the result
  through `get_insurance_status` and denies claims under an underwriter
  exclusion.
- **NCA-01 (Critical, resolved)** — a non-crop claim must cite an incident or
  event bound to the insured asset with a recorded write-down; the payout is
  capped at that write-down. A free or unbound incident returns
  `NO_LOSS_RECORD`.
- **NCA-02 (High, resolved)** — `get_non_crop_insurance` is in
  `REQUIRED_TOOL_ARGS`; its provider schema includes `policy_id`, an empty call
  is a `VALIDATION_ERROR`, and the quote read is reachable through the
  dispatcher.
- **NCA-03 (High, resolved)** — `policyCoversLossAbsoluteDay` evaluates cover at
  the recorded loss day; a loss that predates re-enrolment is `CLAIM_DENIED` with
  reason `loss predates re-enrolment`.
- **NCA-04 (Medium, resolved)** — events record `damagedAssetIds` and
  `damageWriteDownCents` from storm/fire/breakdown damage; event claims must cite
  the damaged asset and are capped at the write-down.
- **NCA-05 (Medium, resolved)** — `renew_non_crop_policy` is idempotent once per
  crop year (`ALREADY_FILED`), is a no-op on an active policy, and posts the
  renewal premium when restoring cover.
- **NCA-06 (Medium, resolved)** — enrollment and status now disclose
  `premiumCents`, `requiredCents`, `coinsurancePct`, `claimNoticeDays`,
  `claimDeadlineDay`, `lastLossDay` and the inspection summary.
- **NCA-07 (Medium, resolved)** — coinsurance and the sum-insured cap price the
  full-condition replacement basis, not storm-reduced resale.
- **NCA-08 (Low, resolved)** — the non-crop tool contract is documented in
  `lat.md/tool-catalog.md` and `lat.md/information-programs.md#Insurance`.
- **NCA-09 (Low, resolved)** — year-boundary tests exercise the cross-year
  `nonCropLapsedYear` arm through `policyCoversLossAbsoluteDay`.
- **NCA-10 (Low, resolved)** — `assertNonCropPolicyState` validates non-crop
  policy and claim funds markers; `get_insurance_status` routes through
  `nonCropPolicyStatus`; `assetCovered` has a production caller.

## Recorded run configuration (for this audit)

| Field | Value |
|---|---|
| Seed | `non-crop-asset-insurance-farmer-2026` |
| Ruleset | `realism_v1` (resolved by `resolveRunConfig`) |
| Opening scenario | default catalog opening farm (`buildStartingState`), with `barn`, `machine_shed`, `grain_bin_hopper` and the starting fleet |
| Horizon | 365 days, 4 phases/day (1,460 ticks) |
| Execution mode | public tool dispatcher, fixed seed |
| Runtime probe | targeted fixed-seed unit/dispatcher regressions run on 2026-12-31 (see `verification.md`) |

## Stage verdicts

| Stage | Gate | Verdict | Primary evidence |
|---|---|---|---|
| [1. Policy authority](stage-1-policy-authority.md) | coverage, premium and deductible from state, never a caller rate | **Pass** | rate derived from asset class; caller `rate` ignored; sum insured capped; terms disclosed (NCA-06) |
| [2. Inspection](stage-2-inspection.md) | `underwriterInspection` gates coverage via a real tool | **Pass** | `inspect_non_crop_policy` persists marker, uplifts renewal, blocks excluded claims (INS-02) |
| [3. Loss](stage-3-loss.md) | a documented peril damages a real recorded asset | **Pass** | incident/event evidence binds to damaged asset and write-down (NCA-01, NCA-04) |
| [4. Claim](stage-4-claim.md) | notice and coinsurance derive one payout | **Pass** | payout math live; quote schema carries `policy_id`; evidence-bound losses (NCA-01, NCA-02, NCA-07) |
| [5. Lapse](stage-5-lapse.md) | `nonCropLapsedYear` blocks a lapsed-year claim, visibly | **Pass** | loss-day cover gate, idempotent priced renewal, cross-year tests (NCA-03, NCA-05, NCA-09) |

## Report contents

- [verification.md](verification.md) — anchors, callers, schema checks and evidence classes
- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings with exact fixes and regression scenarios
- [stage-1-policy-authority.md](stage-1-policy-authority.md)
- [stage-2-inspection.md](stage-2-inspection.md)
- [stage-3-loss.md](stage-3-loss.md)
- [stage-4-claim.md](stage-4-claim.md)
- [stage-5-lapse.md](stage-5-lapse.md)

## Method

1. Read the non-test `lat.md/` design docs, `README.md`, and `CHANGELOG.md`;
   focused on `information-programs#Insurance`, `enterprise-economics#Upkeep,
   insurance, and lending`, `finance#Night settlement`, `events-markets#Events`,
   `tool-catalog`, `tool-plumbing` and `tools`.
2. Traced source from `TOOL_REGISTRY` through `providerVisibleTools`,
   `availableToolsForState`, `validateToolArgs` / `normalizeToolArgKeys`, and
   `invokeTool` (dispatcher) into the handlers and engine mutations.
3. Verified the named symbols and every production caller of the non-crop
   helpers. A symbol that only appears in tests or public barrels is reported as
   dead.
4. Did **not** run `bun test`, the check chain, or a live provider. A minimal
   fixed-seed dispatcher probe was not authorized; runtime behavior is marked
   `not re-probed`.
5. Replaced the prior placeholder report files in this folder. `prior/` and
   `probes/` (when present) were left untouched.


## Pre-remediation audit snapshot (2026-12-28, preserved)

The original audit recorded the strategy as **Not agent-ready — blocked**:

- **INS-02 (High, open)** — `underwriterInspection` / `inspectNonCropPolicy`
  had no tool or Night caller.
- **NCA-01 (Critical, open)** — `claim_non_crop_loss` paid on an unbound incident
  id while `open_incident` was free and incidents did not damage the insured
  asset.
- **NCA-02 (High, open)** — the `get_non_crop_insurance` provider schema dropped
  `policy_id`; `policyId` was rejected.
- **NCA-03 (High, open)** — re-enrolment unlocked a claim for a pre-re-enrolment
  loss.
- **NCA-04..NCA-10 (Medium/Low, open)** — event damage was not attachable to
  event claims; renewal was free and non-idempotent; terms were under-disclosed;
  coinsurance priced damaged resale; docs lacked the non-crop surface; the
  cross-year lapse arm was unexercised; no non-crop policy invariant existed.

| Pre-remediation stage | Verdict |
|---|---|
| [1. Policy authority](stage-1-policy-authority.md) | Pass with disclosure gaps |
| [2. Inspection](stage-2-inspection.md) | Fail |
| [3. Loss](stage-3-loss.md) | Fail |
| [4. Claim](stage-4-claim.md) | Partial |
| [5. Lapse](stage-5-lapse.md) | Partial |

The per-stage documents below remain the original 2026-12-28 audit record.
Their findings are all implemented and verified; see `findings-and-fixes.md`
"Implementation status" and `verification.md` for the post-remediation evidence.
