# Stage 2: What it actually does versus what it only records

Determine whether a hire changes real state or merely posts a cost/crew-day record.

**Audit persona (fixed for every stage).** Seed `audit-rerun3-b014` (source-only: no public-dispatcher or model run was authorised); ruleset `standard` (`CANONICAL` ruleset id); opening scenario `CANONICAL_OPENING_ID` (standard opening, yearIndex 0); horizon 365 days with week 30 in March. Source-derived arithmetic is **source-verified**; prior dated reports are **committed-artifact**; no claim in this folder is **runtime-probed** because no fixed-seed dispatcher probe was authorised. `bun test`, the full check chain and live model providers were not run. A helper, constant, notice or state field with no live caller is not an implemented loop.

## Complete trace

Immediate branch: `hire-contractor.ts:651-688` books current-week capacity via `bookContractor`, validates cash (`:689-698`), then applies the service effect (`:777-1113`). Future branch: `hire-contractor.ts:330-650` persists a `contractor_booking` scheduled item with `effectKind` recorded_only/field_effect, `amountCents`, `quantity`, `contractorSpec` and `dueYearIndex`; `coop-system.ts#settleDueContractorBookings:886-1200` completes it at Night. Service-specific real effect: see the stage note and finding set.

Service-specific note: Immediate hires with product/rate apply via `WO-CONTRACTOR-SPRAY` → `applySprayWorkOrder` (`hire-contractor.ts:979-1041`), bypassing the `spray_field` label gates — finding SP-01. Booked sprays settle only after a bound `spray_field` order.

## Evidence matrix

| Gate | Source symbol | What current source shows | Evidence class |
| --- | --- | --- | --- |
| Exposed | `hire-contractor.ts:651-688`; `coop-system.ts:886-1200` | Booking and completion branches present | source-verified |
| Reachable | `hire-contractor.ts:238-299,689-698` | Cash/field/service preconditions | source-verified |
| Executed | `hire-contractor.ts:777-1113`; `coop-system.ts:750-801` | Handler reaches engine effect | source-verified |
| Effective | `applyCropWorkOrderCompletion`/`applySprayWorkOrder`/`applyHaulWorkOrder`/`installTile` | State changes on live path | source-verified |
| Observable and recoverable | `effectKind` and `effect` response fields | Effect/recordedOnly disclosed | source-verified |
| Settled and durable | `postLedgerEntry:1114-1126`; `adjustReputation:1170` | Ledger/reputation posted once | source-verified |
| Repeatable and economical | same branch on second call | Repeat path uses same seam | source-verified |

## Stage verdict

**Partially functional.** Verdict reflects the stage-specific evidence above; see `findings-and-fixes.md` for ranked gaps.

## Renewal (current source, 2026-11-30)

Renewed against current `src/farmbench` on 2026-11-30: this stage is **partially functional** in current source. Low quote-surface/rounding drift remains; no High or Critical finding is open. Post-remediation context: Booked-spray application gate — `coop-system.ts#boundSprayApplication` requires a completed `spray_field` order with matching field and bookingId. Current authoritative symbols: `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE`, `src/farmbench/engine/application-constraints.ts#sprayDriftDecision`, `src/farmbench/engine/application-constraints.ts#carryoverPlantBackDays`. Evidence class: **source-verified** (symbol existence and wiring read directly); no runtime provider or full suite was run. See `findings-and-fixes.md` for the ranked open/resolved set.
