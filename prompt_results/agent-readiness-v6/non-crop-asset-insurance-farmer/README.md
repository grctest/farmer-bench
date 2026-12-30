# The non-crop-asset-insurance farmer

Audit of FarmBench agentic readiness for the narrow production strategy in
`prompts/scenario-prompts/115-non-crop-asset-insurance-farmer.md`: an agent
insures buildings and machinery under a non-crop policy, then tests premium,
coinsurance, notice, inspection and lapse on an actual asset loss.

Re-derived from current source on 2026-12-28. No source, test, catalog,
configuration or `lat.md/` files were modified.

## Overall verdict

**Not agent-ready for this strategy — blocked.**

The premium/coinsurance/notice arithmetic exists and is live, but the strategy
is not a safe, closed loop:

- **INS-02 (High, still open)** — the inspection gate is not agent-operable:
  `underwriterInspection` / `inspectNonCropPolicy` have no tool or Night caller.
- **NCA-01 (Critical)** — `claim_non_crop_loss` pays on an unbound incident id,
  while `open_incident` creates such incidents for free and incidents do not
  damage the insured asset. The agent can mint an indemnity without an asset
  loss, up to the policy's annual ceiling.
- **NCA-02 (High)** — the provider-visible `get_non_crop_insurance` schema drops
  `policy_id`; validation rejects `policyId`, so the quote/loss-day read tool is
  unreachable through the dispatcher.
- **NCA-03 (High)** — re-enrolment can unlock a claim for a loss that predates
  re-enrolment, contradicting the documented "lapsed policy pays nothing for
  events before re-enrolment" invariant.

## Recorded run configuration (for this audit)

| Field | Value |
|---|---|
| Seed | `non-crop-asset-insurance-farmer-2026` |
| Ruleset | `realism_v1` (resolved by `resolveRunConfig`) |
| Opening scenario | default catalog opening farm (`buildStartingState`), with `barn`, `machine_shed`, `grain_bin_hopper` and the starting fleet |
| Horizon | 365 days, 4 phases/day (1,460 ticks) |
| Execution mode | public tool dispatcher, fixed seed |
| Runtime probe | **not performed** — no operator authorization was given |

All findings in this report are **source-verified** unless explicitly marked
`committed-artifact` (existing tests/docs) or `historical` (prior notes).

## Stage verdicts

| Stage | Gate | Verdict | Primary evidence |
|---|---|---|---|
| [1. Policy authority](stage-1-policy-authority.md) | coverage, premium and deductible from state, never a caller rate | **Pass with disclosure gaps** | rate derived from asset class; caller `rate` ignored; sum insured capped; NCA-06 |
| [2. Inspection](stage-2-inspection.md) | `underwriterInspection` gates coverage via a real tool | **Fail** | `inspectNonCropPolicy` has no tool/Night caller (INS-02) |
| [3. Loss](stage-3-loss.md) | a documented peril damages a real recorded asset | **Fail** | incident evidence is unbound; storm damage is not attachable to event claims (NCA-01, NCA-04) |
| [4. Claim](stage-4-claim.md) | notice and coinsurance derive one payout | **Partial** | payout math is live; `get_non_crop_insurance` is schema-blocked; claim can pay on a free incident (NCA-01, NCA-02) |
| [5. Lapse](stage-5-lapse.md) | `nonCropLapsedYear` blocks a lapsed-year claim, visibly | **Partial** | lapse notice and in-year day gate exist; pre-re-enrolment losses still pay; re-enrol duplicates break invariants (NCA-03, NCA-05) |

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

