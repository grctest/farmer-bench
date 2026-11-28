# Stage 5 — Claim status

**Works (source-verified).** `maltingContractClaimStatus(input)` (`src/farmbench/engine/specialty-contracts.ts:423`) evaluates the persisted malting quality against the published spec and returns a claim decision plus a reason. It is called live by `settle_specialty_contract` at `src/farmbench/tools/registry/markets-specialty.ts:1454`, before the premium/discount branch at `:1524-1541`. The agent can therefore read `reason` (`passedSpec` / failing protein, moisture or germination) and decide whether to claim the contract or accept feed.

`get_malting_n_guidance` (dispatcher-reachable, source-verified) supplies the nitrogen/timing guidance the agent uses to steer quality into the 9-12.5% acceptance band documented in `lat.md/crops.md#Crop quality and rotation memory`.

**Broken / missing.** No gate defect. The gate reason genuinely changes eligibility: an out-of-spec lot takes the feed discount rather than the contract premium.

**Fix.** None.

Grounding: `lat.md/crops.md#Crop quality and rotation memory`, `lat.md/marketing-channels.md#Specialty contracts`.
