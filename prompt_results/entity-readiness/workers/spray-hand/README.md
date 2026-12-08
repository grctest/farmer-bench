# Spray hand (`spray_hand`) audit index

**Entity:** `spray_hand` production specialty ("Crop-protection application").
**Overall verdict:** Partially functional.

Original verdict -> enhanced verdict: **Partially functional -> Partially functional** (enhancement pass).
Enhancement pass: re-verified against current source. 4 findings confirmed, 0 corrected, 0 invalidated,
1 new (NEW-01, Low). Runtime not re-probed.
**Technical support:** Partially functional. The role, both required certifications, the
specialty-to-operation mapping, the spray qualification gate, label/PHI/REI/buffer gates,
PPE/filing/heat-injury plumbing and the drift→complaint→standing chain all exist in current
source. The spray standing-duty path is a reservation only and never applies chemistry, and one
certification-probability expression uses the wrong specialty constant.
**Economic result:** Not verifiable from source alone. No fixed-seed 365-day run was performed
(runtime not re-probed); role profitability cannot be inferred from the scripted reference.

**Evidence setup:** seed 42, current ruleset, opening scenario "standard diversified farm",
horizon 365 days. No dispatcher probe was authorized.

## Files
- [stage-identity-and-qualification.md](stage-identity-and-qualification.md) — stages 1, 3
- [stage-assignment-and-scheduling.md](stage-assignment-and-scheduling.md) — stages 2, 4, 5
- [stage-workforce-and-safety.md](stage-workforce-and-safety.md) — stages 6, 7, 8
- [stage-application-gates.md](stage-application-gates.md) — stages 9, 10, 11
- [stage-failures-economics.md](stage-failures-economics.md) — stages 12, 13
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

All citations are `file:line` into current source unless marked otherwise.
