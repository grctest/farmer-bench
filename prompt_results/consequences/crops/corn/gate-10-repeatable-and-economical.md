# Gate 10 — Repeatable and economical (corn)

Verdict: **Partial / Not fully verified.**

- Technical support: no harness fault was found by reading, but this audit did not run a second season, so the "no harness faults" claim is only source-supported, not runtime-probed. Guard paths reviewed (invalid order, missing input delivery `NEEDS_INPUT_DELIVERY`, duplicate completion) fail as rejections rather than throws per the dispatcher classification `src/farmbench/tools/tool-codes.ts#classifyToolError`.
- Economic result: corn's catalog economics (220 bu/ac at 460¢/bu) support a positive-margin enterprise; continuous-corn penalty and rotation credit both move the margin. No full budget was computed and none is asserted.
- Support cost (owner hours, machinery wear, fuel) is tracked separately from enterprise revenue in the ledger, so a technical pass is not reported as economic success.

Evidence: source-derived; runtime not re-probed.
