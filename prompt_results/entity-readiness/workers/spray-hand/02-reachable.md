# Stage 2 - Reachable

**Gate:** `availableToolsForState`, active-domain/opening-state prerequisites, phase locks, capacity, inventory, cash, certifications and enabling tools let a correct agent arrive without hidden state or caller-forged values.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Certs required at binding | `SPRAY_REQUIRED_CERTIFICATION = 'sprayer_applicator'`, `WPS_REQUIRED_CERTIFICATION = 'wps_handler'` (`scheduler/index.ts:197-203`, checks `:327-372`) | source-verified |
| Certs are earnable | both in `CERT_EXAM_IDS` (`workforce.ts:1180-1187`), exam cost 6000, pass 0.7, max 12, cooldown 7 (`workforce.ts:1044-1060` constants) | source-verified |
| Label gates separate | spray label checks in `src/farmbench/tools/work-order-label-checks.ts` | source-verified |

## Trace

- Tool: `manage_workforce certify`, `create_work_order` spray
- Handler: `attemptCertification`, `operatorQualifiedForOperation`
- Mutation: certifications on `WorkerState`
- Symbols: `CERT_EXAM_IDS`, `SPRAY_REQUIRED_CERTIFICATION`
- Class: source-verified

## Assessment

Pass: uncertified hands cannot bind a spray order.
