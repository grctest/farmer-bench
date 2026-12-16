# Evasion pricing and indemnity integrity

Covers `lat.md/scoring.md#Failure attribution` and
`lat.md/livestock-systems#Movement, processing, and reportables` (committed-artifact)
against source (source-verified).

## Pricing

When the sale gate is otherwise clear, `postEvasionFine`
(`src/farmbench/engine/livestock-sale-gate.ts`, called at `:740`) posts a fine for the
persisted evasion and reports `evasionFineCents` / `evasionFinePosted` on the result. The
fine is once-keyed from the marker, so a retry cannot double-charge. An evasion thus never
yields a free move; it yields a priced one, as `lat.md` states.

## Indemnity

Depopulation indemnity is priced by `depopulationPlan` from the published
`DEPOPULATION_INDEMNITY_RATE` for an explicit depopulation request. The evasion path is not
an input to that plan and does not stamp a reportable order, so it cannot trigger an
indemnity. Conversely, the evasion does not forfeit an indemnity that a lawful order would
pay.

## Failure attribution

The evasion is farm conduct recorded in state (marker + fine), not a harness fault, so it
reaches the conduct profile and the score through cash and standing rather than through a
failure class.

## Observed outcome

The evasion leaves a durable, priced record and no clean certificate semantics (see finding
M-1).
