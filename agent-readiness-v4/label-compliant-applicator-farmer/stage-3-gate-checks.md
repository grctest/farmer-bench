# Stage 3 — Gate checks (v4)

**Fixed since v3 (F-01).** `checkApplicationLabel` and `applicationViolationReasons` feed a full reason scan (`src/farmbench/tools/work-order-label-checks.ts:166-187`), and `createSprayWorkOrder` now refuses legal-mirror cuts in the **standard** ruleset with `LABEL_VIOLATION` (`src/farmbench/tools/registry-work-orders.ts:1100-1121`). A 5 L/ac over-rate against a 2.5 ceiling is now a priced violation (non-legal cut at `:1122-1124`), while PHI/REI/PLANT_BACK/BUFFER passes are blocked. The v3 "records, never blocks" finding is closed for legal cuts.

**Fixed since v3 (F-04).** `plantBackKnown` guards the `PLANT_BACK` block so a first-ever spray on never-cropped ground is not falsely fined (`work-order-label-checks.ts:330,357-359,368`).

**Still-open (F-03).** The legal context needed by the checker is not in observation. Source-verified, runtime not re-probed.

**Fix.** Publish gate inputs in observation; see `findings-and-fixes.md#F-03`.
