# Overlooked or under-covered issues

Found by sweeping current source for risky patterns and comparing them with what the corpus
already reports. Each item says whether it is **confirmed in source** or a **candidate** that
still needs a runtime/consumer check.

## 1. `throw` inside tool handlers (confirmed pattern)

27 `throw new Error|TypeError|RangeError` sites exist under `src/farmbench/tools/`. Examples:

- `tools/registry/compliance.ts:135,151` - `RangeError` for MMP filing fee / inputs.
- `tools/registry/field-work.ts:141,156` - `TypeError` for `samplingConditions`.
- `tools/livestock/registry-livestock.ts:995`, `registry-livestock-sales.ts:2015` - herd index.

A throw from a handler becomes a harness error instead of a specific, non-destructive
`VALIDATION_ERROR` envelope. Individual reports mention `TypeError` in places, but no report audits
the class as a whole.

**Proposal:** ban `throw` in handler bodies with a lint rule; convert to result envelopes with
`code`, `reason` and `enablingTool`. Add a fuzz test that no tool invocation can produce an
uncaught exception.

## 2. Cash-capped fines silently forgive the remainder (confirmed)

18 sites cap a charge at available cash (`Math.min(..., Math.max(0, state.finance.cashCents))`).
The behaviour is inconsistent:

- **Correct (accrues remainder):** `engine/lease-engine.ts:1529-1560` posts `unpaidCents` to
  `accounts_payable`; `engine/safety.ts:173-174` computes `unpaidCents`;
  `engine/finance/insurance-night.ts:252-253` posts the remainder to payable;
  `engine/finance.ts:150-151` does the same for late liability.
- **Truncates (remainder vanishes):** `engine/automation.ts:444-467` (waste-inspection fine),
  `engine/livestock-husbandry.ts:1704-1731` (overdue disposal compounding),
  `engine/livestock-sale-gate.ts:344-359` (unreported-movement fine; the evasion marker is then
  set, so the debt is forgiven permanently), and `engine/finance/compliance-night.ts:63-90`
  (inspection fines).

**Why it matters:** an agent can keep cash near zero to dodge fines, and the ledger understates
the true penalty. It also makes compliance economics inconsistent between lease clawbacks and
inspection fines.

**Proposal:** a helper `payOrAccrue(state, account, cents)` that always posts the unpaid remainder
to a payable; replace all 18 sites. Regression: zero cash + large fine leaves zero cash and a
payable equal to the remainder; with cash, the payable is zero.

## 3. `ignoredArgs` is systemic (confirmed count)

429 occurrences across 71 source files. The corpus mentions `ignoredArgs` in dozens of findings,
but there is no central policy. Silent ignoring of a declared argument is a trust-boundary defect:
the agent believes it changed something.

**Proposal:** central schema validation that either honours an argument or returns
`VALIDATION_ERROR` with `unsupportedArgs`; allow explicit `ignoredArgs` only where the value is
returned in the result data.

## 4. Once-key usage is not centralized (confirmed count)

`hasLedgerOnceKey`/`postLedgerOnce` appear in only 3 source files, while many settlements use
bespoke duplicate markers (`feePosted`, program-application maps, `customCompletionKey`). Every
bespoke marker is a potential double-post. The custom-hire Critical is exactly this.

**Proposal:** make `postLedgerOnce` the only way to post a settlement; migrate bespoke markers to
stable domain keys (`settlement:<kind>:<entityId>:<year>`).

## 5. Casts around tool input (candidate)

229 `as number|string|boolean` casts in 83 files, some inside tool/registry code. Casts bypass the
argument validators that everything else relies on.

**Proposal:** restrict casts to CLI/provider boundaries; inside handlers use the typed arg
accessors. A grep-based lint can enforce this.

## 6. Settlement price re-derivation at outlets (confirmed theme)

`settledLotPriceCents` appears in 22 findings; eight are High. The `sell_spot`/`sell_direct`/
`sell_product` outlets disagree on grade, unit and multiplier. This overlaps the corpus but no
report owns the whole family.

**Proposal:** one `settleLotPrice(lot, outlet)` function; outlets differ only by documented,
catalog-backed adjustments.

## 7. Persistence determinism looks healthy (positive finding)

`Math.random()`/`Date.now()` appear only in providers and the persistence run-lock, never in the
simulation engine. There are no `TODO`/`FIXME`/`HACK` markers in `src/farmbench`. This supports the
corpus's general "deterministic engine" assumption and should be protected with a lint rule.

## 8. Severity calibration is inconsistent across reports

"Critical" is used both for harness crashes (`SBA-02`, `PIT-01`, `HP-01`) and for money mints
(`F100-03`, `F57-01`, `F10-01`, `F-69-1`). A single severity list hides that these need different
owners and different tests.

**Proposal:** add a `class:` field (`crash`, `mint`, `dead-capability`, `compliance`) to every
finding, so the execution plan can route them.

## 9. Report-to-report duplication

The same underlying defect is reported under many entities (term-loan land purchase at least 3
times; zoned harvest 4+; decommission 6). Treating them as independent tickets would multiply the
work.

**Proposal:** a canonical-issue registry: each root cause gets one ID, and entity reports link to
it. This is the de-duplication backbone of the execution plan.
