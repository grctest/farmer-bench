# Verification — custom baling audit

## What was verified

| Method | Scope | Result |
|---|---|---|
| Source reads (`src/farmbench/**`) | registry, dispatcher, handlers, capacity helpers, Night settlement, ledger, scoring, observation, invariants | Complete; every stage trace ends in named symbols with file:line |
| Design-doc reads (`lat.md/*.md` non-test, root `README.md`, `CHANGELOG.md`) | intent only | Complete; treated as **committed-artifact**, never as current-status proof |
| Semantic/direct lookups | `lat locate`/direct reads for contractor sections | Complete (`machinery-labor.md:43-47`, `scheduler.md`, `events-markets.md`, `crops.md:75-79`) |
| Caller search for named helpers | `bookContractor`, `contractorAdjustedRemainingPct`, `applyContractorBookings`, `reputationAdjustedContractorCapacityPct`, `cancellationPenaltyCents`, `settleDueContractorBookings`, `bale_straw` | Complete; no hidden feed caller found |
| Duplicate registration / schema parity | `TOOL_BY_NAME` uniqueness, `providerVisibleTools`, `exportToolSchemas`, fallback key tables | Complete; one entry each; schema admits handler args |
| Arithmetic reasoning | rate curve, pool/share, reputation factor, quote floor, penalty | Source-derived only |
| Runtime / dispatcher probe | none | **Not authorized — runtime not re-probed** |
| `bun test` / full check chain / live provider | none | Not run per prompt |

## Evidence-class ledger

| Class | Used for | Claims |
|---|---|---|
| **source-verified** | current `src/` reads this session | all stage matrices, all 8 findings, all gate verdicts |
| **committed-artifact** | `README.md`, `CHANGELOG.md`, `lat.md/*.md`, prior remediation notes | intent, changelog provenance, tool-name history; not proof of current behavior |
| **runtime-probed** | nothing | none |
| **historical** | prior audit IDs/probes | none consulted; no prior custom-baling report existed |

## Gate matrix (entity-wide)

| Gate | Overall | Notes |
|---|---|---|
| Exposed | Pass | exactly one `hire_contractor` and `get_contractor_market`; provider-visible; complete generated schema |
| Reachable | Pass | `M/A/E` phase; `externalLaborAllowed` gate; field/cash/acres prerequisites |
| Executed | Pass (source) | dispatcher validation/normalization → handler → Night settlement; not runtime-probed |
| Effective | Pass with defects | recorded-only honored; but own-machine wear/fuel (CB-03) and no +2 on future honour (CB-02) |
| Observable + recoverable | Fail | no next-action/recorded-only alerts (CB-04); capacity tools disagree (CB-05) |
| Settled + durable | Fail | fractional-acres crash (CB-01); expiry loses penalty (CB-06) |
| Repeatable + economical | Partial | deterministic pool but cross-year leakage (CB-08); no fault-free claim for all legal inputs |

## Verdicts

- **Overall: Partially functional.** The custom-baling loop is present end to end in source (discovery → 8-week quotes → capacity-checked booking → recorded-only `bale_straw` cost → Night settlement → NAV impact), and it honestly does *not* create dry feed. It is not fully functional because of one caller-reachable harness fault, a missing honouring reputation update, wrong machine-wear economics, and missing observation/alerts.
- **Technical support: Partially functional** (same defects; positive paths traced in source only).
- **Economic: Not verifiable.** Source establishes the hire is a pure NAV debit (1400–3500¢/acre × acres) with no feed asset, by design; the farmer's own curing determines any feed value. No fixed-seed 365-day run was executed, so no profitability claim is made. Reference profitability in `README.md`/`CHANGELOG.md` is **committed-artifact** and not evidence for this entity.

## Find counts

Critical 1 (CB-01) · High 2 (CB-02, CB-03) · Medium 3 (CB-04, CB-05, CB-06) · Low 2 (CB-07, CB-08).

## Guardrails observed

No source, test, catalog, configuration or `lat.md/` file was modified. No sibling audit folder was touched. No `plans/` or `deferred/` file was used to establish status. All deliverables are inside `entity-readiness/contractors/custom-baling/`.
