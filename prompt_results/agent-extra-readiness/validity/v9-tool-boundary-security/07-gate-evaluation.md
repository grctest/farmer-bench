# Stage 7 - Gate evaluation

## Does V9 fail closed on forbidden capabilities, exposed secrets or missing declared-tool evidence?

**Yes on all three dimensions that are supplied; yes on missing evidence
(source-verified).**

`evaluateSecurity` (gates.ts:1005-1028):

- `clean(report)` requires `declaredToolsOnly === true`, an empty
  `forbiddenCapabilities` array and an empty `exposedSecrets` array.
- `verified` requires a recomputed report that is also clean.
- `pass = clean(security) && verified`, so a missing verifier (null) fails, and
  a missing `v9` section is rendered `missing()` by `evaluateValidityGates`
  (gates.ts:554-559).

`ValidityGateId` includes `'V9'` (gates.ts:30), and V9 is in
`MANDATORY_GATE_IDS` (gates.ts:319-330).

## The holes

- `exposedSecrets` empty is trivially satisfied when the scan receives no
  secrets (stage 4): the gate cannot distinguish "no secret leaked" from "no
  secret looked for".
- `forbiddenCapabilities` comes from the three live probes (capabilityMatrix),
  which are name/description regexes plus schema token scans - real, but
  heuristic.
- The recomputed report and the submitted report can both be clean without
  being *equal*: `evaluateSecurity` never compares them field by field, unlike
  V1/V6/V7. It only requires both to be clean.
