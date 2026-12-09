# The non-crop-asset-insurance farmer

## Verdict
**Playable with manual fallback.** Id fields now render instead of disappearing: unknown entity keys fall back to text inputs, machine/structure/incident ids appear in the universal records directory, and every available policy tool is in More Tools and Manual. Non-crop policies themselves are encoded strings inside `programsState.applications`, so there is still no policy list or picker; claim evidence, inspection and a policy/claim case view also remain missing, and two core defects sit behind the claim path.

## Player loop
1. Pick an insurable asset (machine, equipment item or structure) and read its upkeep/condition.
2. Enrol a non-crop policy with a sum insured, deductible and carried/coinsurance amount; the Night pass posts the premium on the renewal day.
3. Keep the policy active; renew after a lapse so later claims respond again.
4. A documented peril (incident or event) damages the asset; record or read the loss evidence.
5. Inspect/underwrite the policy, then claim within the 30-day notice window.
6. If denied, appeal inside the 60-day evidence window; verify one indemnity posts and a second claim on the same loss is refused.

## Required actions
- Orientation: `get_non_crop_insurance`, `get_machinery_status`, `get_infrastructure_status`, `get_upkeep`.
- Policy: `enroll_non_crop_policy`, `renew_non_crop_policy`.
- Loss: `get_incident_status`, event/incident evidence, `claim_non_crop_loss`.
- Recovery: `appeal_insurance_denial`.
- Inspection: `underwriterInspection`/`inspectNonCropPolicy` (engine only today).
- Clock: `end_phase`, `advance_one_day`.

## UX coverage
Machine ids (`machineId`), structure ids (`structureId`) and incidents (`incidentId`) are in the directory (`records.ts:135-184`; `entity-options.ts:41-98`). The non-crop policy id is the insured asset id, but the policy record itself is stored as an encoded `noncrop_policy:` string in `state.programsState.applications`, which the records walk does not decode - so `policy_id` has no matching record kind and renders as text (`schema-form.tsx:732-754`). Manual still refuses to stage a required entity key with zero options (`tool-schema.ts:106-108`).

| Action | Guided Farm | Manual | AI | Gap |
|---|---|---|---|---|
| Read policy (`get_non_crop_insurance`) | Partial - More Tools | Partial - `policy_id` text; no policy list | Generic job only | No policy list or coverage card |
| Enrol/renew (`enroll_non_crop_policy`, `renew_non_crop_policy`) | Partial | Partial - asset id typed from Records, full schema | Generic job only | No policy/asset picker; no coverage, premium or coinsurance preview |
| Inspect (`underwriterInspection`) | Missing | Missing | Generic job only | No provider-visible tool (core INS-02) |
| Claim (`claim_non_crop_loss`) | Partial | Partial - `policy_id` text plus incident/event picker; notice window not shown | Generic job only | No 30-day countdown or loss-evidence link |
| Appeal (`appeal_insurance_denial`) | Partial | Partial - `policy_id` text where the schema exposes it | Generic job only | Denials are not surfaced as cases |
| Loss evidence (incident/event) | Partial - alerts text | Partial - incident picker in the claim form, inbox text | Generic job only | No incident→asset→claim link |
| Upkeep/condition context | Missing | Partial - holdings show condition | Generic job only | No expiry/inspection/records-missing status |

## Critical gaps
1. **No policy list or dashboard.** Non-crop policies are encoded strings in `state.programsState.applications` (`noncrop_policy:` prefix), so the directory cannot list them; coverage, premium, deductible, carried/required coinsurance, renewal day, lapse state and notice window are never shown together. The output is Inbox text.
2. **No claim case view.** The claim form can name the asset id and an incident, but nothing links a damaging incident to the insured asset, shows the notice deadline, the payout math, or the denial/appeal path.
3. **No inspection action exists.** `underwriterInspection` is exported from the engine but no registry tool calls it (INS-02), so premium uplift, exclusions and renewal refusal cannot be exercised.
4. **The claim handler trusts caller `lossDay`.** INS-01 means the UI can show a loss day the engine did not use for `claimNoticeMet`; the form has no way to show which day was authoritative.
5. **Manual's stage gate still blocks.** Required entity keys with zero options cannot be staged even with a rendered text input (`tool-schema.ts:106-108`). Asset and incident ids are in the directory, but `policy_id` is not, so a required `policy_id` is still a dead end in Manual.
6. **The Shop does not help.** Its equipment tab launches machinery purchase only (`shop-dialog.tsx:124-133`); there is no insurance entry point.
7. **The records directory is bounded.** At 800 records, depth 8 and 200 per array (`records.ts:10-13`), later policies or incidents can be truncated.
8. **The AI cockpit is generic.** It launches a run with provider, model, seed and days, with no persona, opening scenario or intervention.

## Recommended UX
1. Add an **Insurance** card listing insured assets and policies with coverage, premium, deductible, coinsurance %, renewal/lapse, inspection status, notice window and claim state.
2. Add a policy/asset picker by decoding non-crop policy records (or publishing them from core) and a claim timeline: loss day, reported day, notice deadline, payout math, denial reason and appeal deadline.
3. Add Guided chores "Insure an asset", "Renew a policy" and "File a claim" with premium/coinsurance previews.
4. Link incidents/events on an insured asset to a claim CTA that pre-fills the loss evidence.
5. Surface inspection findings (uplift, exclusions, renewal offered) as a policy warning once a tool exists.
6. Show a denial case with a renew/appeal CTA.
7. Give the AI cockpit a persona brief and a structured decision feed.

## Priority
P1 - the policy loop is addressable in Manual, but the underwriting/claim evidence path still depends on core fixes (INS-01/INS-02) and has no case surface.

## Acceptance script
1. Start a fixed-seed, 365-day farm with a machine or building.
2. Open Records and confirm machine/structure/incident ids are listed (non-crop policies are encoded strings and are not listed).
3. Enrol a non-crop policy by typing an asset id; confirm that premium, coverage and renewal day appear in the output.
4. Trigger or read an incident on the insured asset; confirm the incident id is in Records.
5. Claim within 30 days using the typed asset id and incident picker; confirm the payout math and one indemnity posting.
6. Re-claim the same loss; confirm it is refused as already filed.
7. Let the policy lapse; confirm a claim is denied and that the UI has no renew CTA (regression case).
8. Appeal a denial inside 60 days; confirm the outcome and evidence requirement.
9. Confirm no inspection tool exists (core INS-02) and no policy/claim card exists.

## Core dependencies (out of scope)
- INS-02 (High): `underwriterInspection` still has no caller. A provider-visible inspection tool is core work, not a frontend fix.
- INS-01 (High): the claim handler trusts caller `lossDay` for `claimNoticeMet` while the evidence day is ignored.
- `indemnityCentsFromPolicy` has a live Night caller; the settlement path itself exists.

## Post-pass update
- **What changed:** The first pass said every policy tool keyed on an insured-asset id the UI never offered and that the Shop was unreachable. Entity fields now render (text fallback when no records), asset and incident ids are in the records directory, every available tool is in More Tools, the Shop is wired, and New Farm accepts a seed. The verdict moved from **Not playable** to **Playable with manual fallback** for the addressable parts.
- **What still blocks it, frontend-fixable:** no policy list (non-crop policies are encoded strings), no policy/claim case surface, no notice countdown, payout math or denial/appeal view, no incident→asset→claim link, no inspection findings display.
- **What still blocks it, core dependencies:** INS-02 (no inspection tool) and INS-01 (caller `lossDay` trusted); structured non-crop policy records would also need core support or a frontend decoder of the encoded application strings.
