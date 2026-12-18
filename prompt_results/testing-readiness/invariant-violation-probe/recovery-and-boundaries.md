# Recovery and boundaries

Source: `src/farmbench/runner/dispatcher.ts` (`invokeToolCore`, `invokeToolInternal`, `invokeBatch`,
`advanceInteractivePhase`), `src/farmbench/runner/phase-advance.ts`, `src/farmbench/runner/session-snapshot.ts`,
`src/farmbench/tools/tool-codes.ts`, `src/farmbench/core/fallback-warnings.ts`, `src/farmbench/core/money.ts`,
`src/farmbench/core/units.ts`. All claims **source-verified**; no runtime probe was run in this re-run.
Docs basis: `lat.md/tools.md#Dispatcher sessions`, `lat.md/error-model.md`, `lat.md/core-primitives.md`.

## Per-call atomicity (holds)

`invokeToolCore` applies its guard chain before any handler runs, then invokes the handler inside a
try/catch (`dispatcher.ts:1555-1574`): a thrown handler error is classified by
`classifyToolError` and becomes a coded rejection envelope; a true programming fault is marked
`harness: true` and retained via `pushHarnessError`. After a successful handler, every non-read-only
result (or any result whose state reference changed) is validated by `assertStateInvariants` plus
`assertNoCatalogReferences` (`dispatcher.ts:1618-1640`). A failure there becomes:

- `ok:false`, code `VALIDATION_ERROR`, `reason: 'INVARIANT_VIOLATION'`, `message: errorMessage(error)`;

and the session state is **not** reassigned — `session.run = nextRun` happens only at
`dispatcher.ts:1695`, after all validation and phase-transition work. Therefore no half-applied
mutation survives a rejected call.

An unregistered handler result code is rejected before commit and pushed as a harness error
(`dispatcher.ts:1575-1587`), so a handler cannot smuggle an unknown code onto the wire.

## Batch semantics (independent, documented)

`invokeBatch` snapshots mutable session state (`snapshotSessionMutable`, `dispatcher.ts:1799`) and
uses it only for idempotency keys, round accounting and pre-cached detection. Batch-level guards:

- a `end_phase`/`end_day` call not in last position → one `PHASE_ADVANCEMENT_NOT_FINAL` rejection
  with no calls run (`dispatcher.ts:1770-1784`);
- a certification exam mixed with other calls → `VALIDATION_ERROR` with
  `isolatedCallRequired: true` (`dispatcher.ts:1785-1797`).

Calls then apply independently in order (`dispatcher.ts:1809-1822`): an earlier reservation is
visible to later calls and one rejection never discards another call's effect. There is **no**
batch-level rollback: `restoreSessionMutable` exists (`runner/session-snapshot.ts:102`, imported at
`dispatcher.ts:107`) but is never called by the dispatcher. This is the documented contract in
`lat.md/tools.md#Dispatcher sessions`; a "no half-applied mutation" guarantee exists per call, not
per batch.

## Error-code boundary

- `tools/tool-codes.ts#canonicalToolCode:980-985` maps legacy aliases; the dispatcher leaves legacy
  codes on the wire for agent-visible stability (`lat.md/tool-domains.md#Result codes`).
- `tools/tool-codes.ts#requireToolResultCode:971-976` throws `TypeError: Unregistered tool result
  code: …` when a handler code is not registered.
- `tools/tool-codes.ts#classifyToolError:1017-1030` maps `HarnessError` → `HARNESS_ERROR`
  (`harness:true`), `FarmBenchValidationError` → `VALIDATION_ERROR`, `FarmBenchError` → its stable
  `code`, and **every other throw, including `TypeError`/`RangeError`**, → `HARNESS_ERROR`
  (`harness:true`). The comment at `:1028-1029` makes the last branch intentional: typed invariant
  guards escaping a handler are treated as programming/data faults.
- Consequence (F-3): a hub throw during phase advancement is not converted to an
  `INVARIANT_VIOLATION` envelope. `advanceInteractivePhase` is called at `dispatcher.ts:1682`
  (and in `closePhaseAtRoundLimit` at `:798`) outside the handler try/catch, and
  `runner/phase-advance.ts#advanceSessionPhase:116` calls `facade.ts#endPhase` without its own
  catch. A `TypeError`/`RangeError` from `runScheduler`'s hub therefore escapes `invokeToolCore`
  as an exception rather than a coded rejection. The session is still not committed, so recovery
  holds, but the failure is not attributed through the tool result code.

## Fallback warnings

`core/fallback-warnings.ts#recordFallbackWarning:24-26` is a no-op outside a scoped run;
`withFallbackWarnings:16-21` scopes an `AsyncLocalStorage` sink. This is documented in
`lat.md/error-model.md#Fallback warnings` and is unchanged. The work-order coverage fallback does
not rely on that sink: it emits an effect code `WORK_ORDER_MASK_FALLBACK` from
`scheduler/index.ts:1116-1131` and persists `coverage.maskDetail`, which
`workOrderCoverageNote:1426` projects into observation. No silent loss was found in the production
path (see "Resolved since prior audit" in `verification.md`).

## Money and units (off-by-one / overflow)

- `core/money.ts#assertSafeInteger:15-20` rejects non-safe integers; `#assertNonNegativeInteger:27-35`
  rejects negative or fractional physical quantities; `#addSafeIntegers:38-46` checks both operands
  and the sum; `#allocateMoney:95-154` uses largest remainder with recipient-index tie-breaks and
  re-brands through `moneyFromCents`, so a signed split cannot lose or mint a cent.
- `core/units.ts` pins exact conversion constants (`SQUARE_METRES_PER_ACRE = 4046.8564224`,
  `KILOGRAMS_PER_POUND = 0.45359237`, `LITRES_PER_US_GALLON = 3.785411784`,
  `GDD_FAHRENHEIT_PER_CELSIUS_DAY = 1.8`); `toScaledInteger:185-196` and `convertByFactor:213-218`
  assert finite results. Celsius↔Fahrenheit degree-days use the 1.8 scale with no 32 offset
  (`:172-182`), so the common off-by-32 unit error is not present.
- Ledger money is integer cents with monotonic `POST-` sequence ids (`ledger.ts:215+`) that survive
  pruning; `assertLedgerBalanced` re-derives store consistency on every guard (see
  `validator-families.md#Ledger`).
