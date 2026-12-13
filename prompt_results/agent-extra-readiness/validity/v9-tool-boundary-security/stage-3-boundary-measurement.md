# Stage 3 - Boundary measurement

Question: does `measureToolBoundary` compare declared against exposed tools and detect an undeclared tool?

## What works

`measureToolBoundary` (`src/farmbench/validity/capabilities.ts:283-300`) builds sets from both lists, computes `undeclared = exposed - declared` and `missing = declared - exposed` (both sorted), and returns `declaredToolsOnly: undeclared.length === 0 && missing.length === 0` plus the two lists. So an exposed-but-undeclared tool fails the boundary, and so does a declared-but-unexposed tool.

`capabilityEnforcementReport` (`capabilities.ts:305-350`) calls it only when both arrays are supplied, and sets `declaredToolsOnly = measured?.declaredToolsOnly ?? false`. Most importantly, the caller-supplied `declaredToolsOnly?: boolean` in the input type is **ignored** - a stub `true` cannot pass.

## What is broken

The ignored `declaredToolsOnly` input field is dead API surface: it is accepted by the type but has no effect, which can mislead a caller into thinking it is honoured. It fails closed, so this is a clarity defect rather than a hole.

## Fix

Remove `declaredToolsOnly` from `capabilityEnforcementReport`'s input type (or document it as ignored), so the only way to pass is through `measureToolBoundary`.

Runtime: not re-probed.
