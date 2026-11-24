# Stage 4 — Application (v4)

**Works (F11).** `apply_manure` derives nutrients from species profiles, validates units, records compliance applications, mutates field soil N, and records winter/setback/incorporation violations at reduced efficacy (`tools/registry/manure.ts:199-330`).

**Still broken.** F4: the advertised provider schema still omits handler-required args even though the description now lists them (`manure.ts:635-640`; `input-schema-fallbacks.ts:132`). F5: setback distances still come from static field state, so a default field has no real setback decision. F8: the calibrated liquid-CFO snow/frozen split remains opt-in. Source-verified, runtime not re-probed.
