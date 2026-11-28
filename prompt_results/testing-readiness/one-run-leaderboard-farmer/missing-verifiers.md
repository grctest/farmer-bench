# Missing verifiers

**Docs:** `lat.md/remediation-state.md#Publication and validity`, `lat.md/validity-evidence.md#Coverage and methodology`. **Source:** `validity/gates.ts:299,390`, `validity/publish-gate.ts:46-65`, `validity/capabilities.ts#capabilityEnforcementReport:230`. Evidence `S`.

## Intended behaviour

An absent verifier must produce `publishable:false` with a named failing gate.

## Verified path

| Lever | Observed | Class |
| --- | --- | --- |
| Omit verifiers | V1/V3 fail (`gates.ts:299,390`) `S` | guarded |
| Publication decision | `evaluatePublicationGate` ANDs `report.publishable`, `verifiersSatisfied` and `evidenceComplete`, naming failing gates in `reason` (`publish-gate.ts:55-65`) `S` | guarded |
| Missing declared-tool evidence | `capabilityEnforcementReport` fails closed (`capabilities.ts:230-262`) `S` | guarded |

## Verdict

**HELD.** No open finding on this path.
