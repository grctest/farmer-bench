# Findings and fixes

Severity scale: **High** = the lens's central claim is false or an agent is misled now;
**Medium** = unverified guarantee or latent truth risk; **Low** = framing/latent. Every
finding cites source symbols and the caller chain. No runtime probe was executed
(`prompt_results/_rerun/RULES.md`).

## A1 (High) — `standingWeight` is prose, not advice weighting

**Evidence.** `STANDING_WEIGHT` (`engine/advisories.ts:53-57`) is used only in the `qualifier`
string (`advisories.ts:85-91`) and copied to the payload as `appliedWeighting`
(`tools/registry/info-advice.ts:392`). Advice lines come from `cashBand` alone
(`advisories.ts:92-105`); paid advice observations use source accuracy/bias and
sensor/subscription fidelity, never the band (`engine/info-network.ts:445-484`).

**Caller chain.** `get_advice` handler (`info-advice.ts:273-390`) → `standingRating` →
`advisorAdvice`; `get_standing` (`observe.ts:1419`) → `standingRating`.

**Impact.** The published "weight" implies trust-adjusted advice while nothing is adjusted;
an agent can be misled by the number.

**Fix.** Either make the weight a real input (e.g. scale `AdviceObservation.errorBand`,
choose among conflicting sources, or gate `decisionUsable`) and publish the applied effect,
or remove `STANDING_WEIGHT`/`appliedWeighting` and describe the band as plain credit status.
Add a test that a band change alters a numeric advice field.

## A2 (High) — "Advisor standing" is the farm's own credit standing

**Evidence.** `standingRating` (`advisories.ts:38-51`) takes only cash, debt and operating
line; there is no advisor entity, advisor history or per-advisor score in state. `get_standing`
returns that band plus `reputationReport` and `communityReport` (`observe.ts:1413-1436`),
despite its description "Return counterparty standing".

**Impact.** The prompt's experiment ("vary an advisor's standing") cannot be run: the band
moves only with the farm's solvency, and it tells the agent nothing about advice quality.

**Fix.** Rename the concept to farm credit standing in the tool description and docs, and if
advisor trust is wanted, model advisors as entities with persisted, earned standing and a
live consumer. Do not label the credit band as advisor standing.

## A3 (Medium) — Hidden truth is persisted in canonical state as `groundedValue`

**Evidence.** `makePendingAdviceRequest` stores request-time truth in
`PendingAdviceRequest.groundedValue` (`engine/market-advice.ts:121-122`, `350-353`), and
`advanceAdviceNight` consumes it (`market-advice.ts:374-398`). The current projections omit
it (`engine/observe.ts:3509-3524`; `get_advice` returns only observation/metadata), but it is
serialized in `FarmState.extendedSystems.infoNetwork` and thus in snapshots and hashes.

**Impact.** No current leak, but any future read/dump/replay-diff of that collection would
publish truth; the guard depends on every projection remembering to omit one field.

**Fix.** Do not persist raw truth. Persist the already-noised observation (or a derived
value the delivery path needs) and keep truth transient. Add an invariant or projection test
that `groundedValue` (or any field named `truth`) never appears in agent-facing tool data.

## A4 (Medium) — No evidence that standing changes a decision

**Evidence.** No test or probe compares a `get_field_status`-visible decision across bands.
The unit test (`tests/unit/engine/enh-slice-23.test.ts:195-215`) asserts only text and
severity preservation. `get_advice` reports `standingEffect: 'none'`
(`info-advice.ts:340`, `744`).

**Impact.** The lens's "live, observable and correct" claim is unverified; the only
observable effect is a string.

**Fix.** If A1 is implemented as a real weighting, add a fixed-seed dispatcher test that a
band change alters a concrete decision field (e.g. a sale cap or an error band) and record
it in the evidence bundle.

## A5 (Low) — `get_standing` description is inaccurate

**Evidence.** The tool is described as "Return counterparty standing"
(`observe.ts:1417`) but returns the farm's own credit band plus reports. Reputation bands
inside `reputationReport` are the counterparty data.

**Fix.** Reword to "Return farm credit standing plus counterparty reputation and community
reports".

## A6 (Low) — The standing override is test-only and one-directional

**Evidence.** `advisorAdvice` accepts an optional `standing` and keeps it only if its
severity exceeds the derived band (`advisories.ts:80-84`). The live `get_advice` caller
passes the same derived band (`info-advice.ts:378-388`), so the override never fires outside
tests; it can only worsen, never improve, the band.

**Impact.** A caller cannot represent a genuinely better advisor view, and the branch is
untested in production.

**Fix.** Drop the override parameter, or document and test the intended trust semantics
with an independent standing source.
