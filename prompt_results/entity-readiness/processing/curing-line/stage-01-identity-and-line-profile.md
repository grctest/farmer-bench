# Stage 1 — Identity and line profile (`curing`)

Evidence frame: seed `1`, `standard` ruleset, default opening scenario, 365-day horizon (recorded, not executed). All current claims **source-verified**; doc intent **committed-artifact**; runtime **not re-probed**.

## Evidence matrix

| Gate | Result | Source symbol / line | Evidence class |
|---|---|---|---|
| Exposed | Pass — `curing` is one row in the single profile table; no duplicate/shadow row | `src/farmbench/engine/value-added-processing.ts#PROCESSING_LINES.curing` `:129-152`; `lat.md/crop-operations.md#Value-added processing` `:121` | source-verified / committed-artifact |
| Reachable | Pass — profile resolved through `isProcessingLineId`/`PROCESSING_LINES[kind]`; status published in every phase | `value-added-processing.ts#isProcessingLineId` `:548-550`; `tools/registry/value-added-processing.ts` `:89-105`, `:177-186` | source-verified |
| Executed | N/A for identity; exercised by stages 2–3 | — | source-verified |
| Effective | Pass — published numbers match the audited profile exactly | `PROCESSING_LINES.curing` `:129-152` | source-verified |
| Observable | Pass — status publishes `profiles` and `lineCatalog` | `tools/registry/value-added-processing.ts:241`; `observe-alerts.ts#valueAddedObservation.lineCatalog` `:2435-2443` | source-verified |
| Settled/durable | Pass — the later structure contributes NAV once (stage 2/9) | `scoring.ts#collectRawSums` `:790-796` | source-verified |
| Repeatable | Pass — `MAX_PROCESSING_LINES = 6` bounds line records; invariant enforces it | `value-added-processing.ts:288`; `state/invariants-extra.ts#assertValueAddedState` `:961-980` | source-verified |

**Verdict: Fully functional.**

## Complete trace

- **Public tool/action + schema.** `get_value_added_status` (phase `*`, `field_work`, read-only) returns `profiles: PROCESSING_LINES` (`tools/registry/value-added-processing.ts:180-186`, `:241`); `build_processing_line` accepts `kind` / `lineKind` (`:89-105`). Generated schemas admit both spellings via the recorded table and `COMMON_TOOL_ARG_KEYS` (`input-schema-fallbacks.ts:1199-1278`).
- **Registration / availability.** `valueAddedToolEntries` (`:85-326`) registers each entry once; `isAgentAdmitted` (registry `:962`) plus `providerVisibleTools` (`:968-970`) make them provider-visible; neither identity tool has an `available(state)` predicate, so only phase gating applies (`toolsForPhase` `:1037-1039`).
- **Handler.** `build_processing_line.invoke` reads `stringArgAny(input,'kind','lineKind')` and refuses `UNKNOWN_PRODUCT` before calling `buildProcessingLine` (`:97-104`).
- **Engine mutation.** None for identity; the profile is a frozen-by-convention `as const` table entry.
- **Scheduler/Night caller.** None at identity time; the profile is later read by `buildProcessingLine` (`:744`), `processValueAddedBatch` (`:897`), and Night expiry math (`:1205`).
- **Persisted state / invariants.** `valueAdded.lines[].kind: ProcessingLineId`; `assertValueAddedState` calls `isProcessingLineId(line.kind)`, requires non-empty unique ids and `lines.length <= 6` (`invariants-extra.ts:961-980`).
- **Observation / alert.** `get_value_added_status` returns the full `PROCESSING_LINES` table and per-line `label`, `capacityKgPerDay`, `resaleValueCents`; `valueAddedObservation.lineCatalog` returns `kind, label, capitalCents, capacityKgPerDay, yieldRatio, shelfLifeDays, salePriceCentsPerKg` (`observe-alerts.ts:2323-2341`, `:2435-2443`).
- **Ledger / NAV settlement.** Not at identity; the line later posts 6,800,000¢ of equipment capital (stage 2) and its structure is counted once in NAV (stage 9).
- **Exact profile (source-verified).** label `Curing and smoking`; `capitalCents = 6_800_000`; `capacityKgPerDay = 90`; `labourMinutesPerKg = 22`; `energyCentsPerKg = 540`; `yieldRatio = 0.72`; `shelfLifeDays = 90`; `grade = 'cured'`; `inputProductId = 'meat'` with 10 meat aliases; `salePriceCentsPerKg = 3_000`. This matches the prompt's stated identity (Curing, 6,800,000¢, 90 kg/day, 0.72, 90-day shelf life, 3,000¢/kg).
