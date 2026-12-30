# Stage 02 — Enrolment and eligibility

**Verdict: Fully functional (`source-verified`), with one Medium caveat (PF-03).**
`apply_certification` gates on state-derived practice evidence, charges the published fee, records dated status once, and rejects non-destructively.

## Public surface and schema

- Tool: `apply_certification`, `domain: 'certification'`, `phase: 'M/A/E'`, no `available` predicate beyond phase, registered at order 75 in `src/farmbench/tools/registry/certification.ts#certificationToolEntries` (spread into `TOOL_REGISTRY` at `src/farmbench/tools/registry.ts`).
- Provider-visible (not a placeholder); export schema comes from the same registry entry.
- Schema (`inputSchema`): `certification`, `certificationId`, `certification_id`, `program` (all string aliases), `acres` (number `> 0`), `confirm` (boolean), `answers` (object), `notes` (string), `additionalProperties: false`.
- Handler aliases read via `stringArgAny(input, 'certification', 'certificationId', 'certification_id', 'program')` and `numberArg(input, 'acres', totalAcres)`. `answers`/`notes` are schema-advertised but unused by the handler.

## Trace: handler → engine → persisted state

1. Look up the definition in `certificationsWithTransitional(context.catalog.certifications.certifications)`; unknown id → `UNKNOWN_CERTIFICATION`, state unchanged.
2. **Duplicate guard:** an application with the same `certificationId` whose derived status is not `expired` → `ALREADY_ENROLLED` with the existing id; state unchanged. `pollinator_friendly` has no `expiresAt`, so the guard is permanent.
3. **Acres validation:** `acres` defaults to total farm acres; rejected unless finite, `> 0` and `<= totalAcres + 1e-9` → `VALIDATION_ERROR`.
4. **Unreachable-run check:** `certificationUnreachableThisRun(definition, clock)` is false for `transition_years: 0`; no confirmation is required. (Multi-year cases return `CONFIRM_REQUIRED`.)
5. **Practice gate:** `certificationPracticeReady(definition, state)` (`src/farmbench/engine/certifications.ts:465`). For `category === 'pollinator'`:
   - (a) an eligible crop must be present in a field `cropStand` or `fieldHistory`; else `FIELD_PRACTICE_INELIGIBLE` with `reason: 'pollinator_friendly requires recorded habitat or pollinator crop work'`.
   - (b) at least one of `certificationLowDriftTicketRecorded` (`certifications.ts:397`) or `certificationHabitatWorkRecorded` (`certifications.ts:423`) must be true; else `FIELD_PRACTICE_INELIGIBLE` with `reason: 'pollinator_friendly requires a low-drift spray ticket or recorded habitat work on an eligible crop'`.
     - Low-drift ticket: a `status === 'complete'` `spray_field` work order whose `effectData` has `bufferM >= POLLINATOR_LOW_DRIFT_MIN_BUFFER_M` (15 m), a defined `stopRule`, `readBack.confirmed === true`, and a field currently standing a covered crop (`marketCrop`).
     - Habitat work: an `ecosystemMarkets.records` entry whose `practice` contains `habitat`, status `pending`/`enrolled`/`verified`, and whose `fieldId` stands a covered crop; **or** an `operationsLog` entry with `filedByAgent` and `action` containing `habitat` and `targetId` on a covered-crop field.
   - The gate is evaluated from persisted state only; caller `answers` cannot satisfy it.
6. **Cash gate:** `state.finance.cashCents < application.feeCents` → `INSUFFICIENT_FUNDS` with `enablingTool: 'borrow_operating_line'`; state unchanged.
7. **Charge once:** `postLedgerEntry(state.ledger, clock, 'Certification fee: <name>', [debit marketing, credit cash])` for `feeCents = round(acres * 1000)`; `finance.cashCents` is recomputed from the ledger.
8. **Persist:** `createCertificationApplication` (`certifications.ts:946`) builds the application — id `CERT-<year>-<day>-<n+1>`, `status: 'certified'` (zero transition), `certifiedAt = clock`, `records: []`, `recordCount: 0` — appended to `extendedSystems.certifications.applications`.
9. **Result:** `OK` with `applicationId`, `certificationId`, `name`, `feeCents`, `transitionYears: 0`, `daysRemaining`, `premiumPct: 6`, `annualRecordRequirement: 1`, `expectedRecords`.

Every rejection returns the original `state`, so no cash or application is posted on failure.

## Evidence matrix

| Gate | Check | Evidence class | Result |
|---|---|---|---|
| Exposed | Schema admits the read args and aliases (`certification`, `certificationId`, `certification_id`, `program`, `acres`, `confirm`) | `source-verified` | Pass |
| Reachable | Available in `M/A/E` via `availableToolsForState` (no additional predicate) | `source-verified` | Pass |
| Executed | Handler validates, gates, posts ledger and appends application | `source-verified` | Pass |
| Effective | Fee = 1000 c/ac × acres, deducted once; application state stores `startedAt`/`certifiedAt` | `source-verified` | Pass |
| Observable | `get_certifications` and observation list the application after enrolment | `source-verified` | Pass |
| Failure | Unknown / duplicate / bad acres / no practice / no cash each return specific code and unchanged state | `source-verified` | Pass |
| Invariants | `assertCertifications` checks id uniqueness, enum, `acres > 0`, integer fee/count, `startedAt` | `source-verified` | Pass |

## Caveats

- **PF-03 (Medium):** The habitat branch accepts a self-attested `file_log_entry` operation (`action: 'habitat'`, `targetId: <eligible field>`), which the `file_log_entry` tool writes with `filedByAgent: true` without a work order or verification. This satisfies the practice gate cheaply; the gate does not verify the habitat actually exists.
- `acres` is bounded only by total farm acreage, not by eligible-crop acreage. Passing fewer acres pays a smaller fee but also lowers the 200 units/acre annual premium cap, so this is not a fee-evasion path.
- The practice gate is evaluated only at application time; if no low-drift spray or habitat log existed at application the agent must create that state and retry (recoverable).
