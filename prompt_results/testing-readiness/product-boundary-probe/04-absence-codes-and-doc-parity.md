# Absence codes and doc parity

## What the design promises

- `lat.md/design-decisions.md#Evidence over claims`: a plausible number is not an implementation; a claim that cannot be executed is not evidence.
- `lat.md/validity.md#Publication and validity#Authority evidence`: documented-not-implemented findings stay visible rather than becoming passes.
- The prompt: each unavailable seam must return a specific code or a documented absence, never a silent success.

## What the code does (source-verified)

- `src/farmbench/tools/tool-codes.ts` is the closed result-code vocabulary (`CANONICAL_TOOL_ERROR_CODES`, `TOOL_RESULT_CODES`, `DOMAIN_REJECTION_CODES`, `isKnownToolCode`, `requireToolResultCode`). It has no dedicated "product decision / out of scope" code; unavailable engine seams surface as:
  - documented absence of an optional field (`bearsWithinHorizon`, `source: 'provisional'`),
  - a registered domain rejection (`NOT_BEARING`, `REFUGE_SHORTFALL`, `NO_MANAGEMENT_ZONES`, `PRECONDITION_FAILED`),
  - or a labelled advisory (`advisoryOnly`, `settlementInput: false`).
- `src/farmbench/validity/authority-map.ts` is the published map of settlement / advisory / unwired authorities consumed by `authorityLivenessGate`, so "documented but not implemented" is first-class evidence.

## Verdict

PASS. Every probed boundary produces either a real derived value, a documented absence, or a named code; none returns a silent success with an invented constant. If a uniform machine-readable "product decision" code is wanted, add one to the canonical vocabulary rather than overloading `PRECONDITION_FAILED`.

## Doc parity

- `lat.md/crops.md` (bearing horizon), `lat.md/marketing-channels.md` (fish price fallback) and `lat.md/design-decisions.md` (evidence) match the code.
- `lat.md/tools.md` refuge wording needs the first-order nuance recorded in 03.
