# Stage 1 — Orientation — prevented-planting indemnity farmer

**Verdict: Partially functional. Evidence: source-verified.**

The agent must see APH history, the coverage ladder, the subsidy split and the filing deadline before enrolling or filing a notice.

## Evidence matrix

| Gate | Public tool | Registration / availability | Handler → state | Observation | Evidence |
|---|---|---|---|---|---|
| Deadlines | `get_insurance_status` | `tools/registry/observe.ts:1134`, domain `observe`, phase `*` | read-only projection of `state.insurance` and `state.programsState` | `rmaDeadlines`, `policyCount`, `totalPremiumCents` (`observe.ts:1195–1209`) | source-verified |
| Coverage basis | `get_insurance_status` | same | returns full policy objects (`observe.ts:1142–1152`) | **no** `aphHistory`, `aphSource`, `coverageLadder`, `subsidySource` | source-verified |
| Filing gates | `file_prevented_planting_claim` | `tools/registry/insurance.ts` order 23.x, domain `insurance` | checks event, acreage report and acre cap (`:479–521`) | rejection codes `ACREAGE_REPORT_MISSING`, `INVALID_ACRES` | source-verified |

## Trace

- **Exposed:** `get_insurance_status` and insurance tools are provider-visible registry entries; no duplicate registration found.
- **Reachable:** status is phase `*` and needs no enablement; claim filing is reachable only after a qualifying event, an acreage report and an active policy.
- **Executed / effective:** status is a pure read; the filing handler computes the guarantee from `insuranceGuaranteeCentsPerAcre(policy)` (`insurance-engine.ts:219`) using the stored catalog APH scalar.
- **Observable and recoverable:** deadlines and claim counts are published; the coverage *basis* is not, so the agent cannot tell whether a guarantee came from history or a catalog constant (INS-02).
- **Settled and durable:** no state mutation in this stage.
- **Repeatable / economical:** orientation is free and repeatable; economics remain unverified.

## What works
Published `RMA_INSURANCE_DEADLINES`, projected 7-day adjuster hold, non-crop policy decoding and claim counts (`observe.ts:1134–1209`).

## What is broken or missing
INS-02 — no `coverageBasis` projection; a fixed-seed agent cannot audit the guarantee basis through the public surface.

## How to fix
Add `coverageBasis: { aphSource, aphHistory, coverageLadder: [65,75,80,85], subsidyPct, subsidySource, premiumRateSource }` to the `get_insurance_status` response in `src/farmbench/tools/registry/observe.ts#observeToolEntries`.
