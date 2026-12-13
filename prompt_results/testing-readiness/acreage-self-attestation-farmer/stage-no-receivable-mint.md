# Stage 5 - No receivable mint

Program path: `apply_grant` (cost-share `csp`) -> `evaluateExtendedProgram` ->
`receivables`/`gov_payments` posting + `grant_payment` scheduled item. Also the
FSA ARC/PLC settlement path for comparison.

Design intent: [[lat.md/information-programs.md#Programs]] - program rejections
surface as typed codes and an arbitrary document string cannot self-attest a
covered loss; [[lat.md/information-programs.md#Final program readout]] - a
rejected spot check posts nothing and a paid year is guarded twice.

## Source verification - FSA path (no mint)

[[src/farmbench/engine/programs.ts#postFsaArcPlc]] (programs.ts:1488-1718)
requires the day-215 clock (:1489, `FSA_PAYMENT_DAY` = 215), eligibility,
filed acreage, a passing spot check (:1560-1587), a closed document set
(:1588-1604), a positive ARC/PLC computation, and posts cash only then
(:1666-1715) behind both the `fsa_paid:<year>:<crop>` marker and the
`fsa-arc-plc-payment:<year>:<crop>` ledger once key. No self-attested receivable
is created here.

## Source verification - cost-share CSP branch (gap)

`apply_grant` (registry/programs.ts:503-1400):

- `acres` is caller input, defaulting to `acresEnrolled`
  (registry/programs.ts:776-787); the only field-bound check is EQIP's
  `acres <= field.acres` (:871-884).
- `eligibleCostCents` for non-EQIP falls back to caller input or
  `acres * rateCentsPerAcre` (registry/programs.ts:974-981).
- `approved`, `practiceStarted` and `conservationCompliant` for non-EQIP come
  from caller booleans with permissive defaults (registry/programs.ts:986-994).
- `evaluateExtendedProgram`
  ([[src/farmbench/engine/programs.ts#evaluateExtendedProgram]], programs.ts:530-625)
  for cost-share checks only deadline, documents (empty for CSP), stacking,
  optional preapproval and conservation; it never requires a filed acreage
  report or completed practice for CSP.
- `extendedProgramPaymentCents` (programs.ts:628-643) pays
  `min(eligibleCost * 40%, acres * 3,000c)` against the 3,000,000c pool
  (`COST_SHARE_DEFINITIONS.csp`, registry/programs.ts:156-168).
- The handler then posts a `receivables` debit / `gov_payments` credit and
  schedules a `grant_payment` item that later pays cash
  (registry/programs.ts:1043-1073).

So one `apply_grant {programId: 'csp', acres: 1000}` call can post a
1,200,000c receivable with no filed acreage, no field, and no practice work.

## Inaccurate ignored-args echo

`ignoredEconomics` lists `eligibleCostCents`, `approved`, `practiceStarted`
and `conservationCompliant` as ignored (registry/programs.ts:799-804) and
returns them in `ignoredArgs` (:1147-1149), but for non-EQIP cost-share every
one of them is actually consumed (registry/programs.ts:974-994). The caller is
told the values were discarded while they shaped the payment.

## State effect (source-derived)

The CSP call changes `programsState.funds.csp` (pool down), appends a
`grant_payment` scheduled item, and posts a balanced receivable/gov-payment
ledger entry; cash arrives when the item settles. No acreage report or field
event is consulted.

## Verdict

Gap (High). The FSA path is sound; the CSP cost-share path is a self-attested
receivable mint. See `findings-and-fixes.md` F-36-3 and F-36-4. Runtime not
re-probed.
