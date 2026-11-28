# Stage 8 — Evidence and settlement

**Status: PARTIAL.** A fixed-seed year yields observable scheduling and state, but not
proof that producers precede consumers. *Evidence: runtime-probed + source-verified.*

Seed-1 opening probe: `get_observation` returned `ok:true`, fields with
`trafficableSourceTick`/`trafficableAsOf`, and `noticeCount:0`; `standardSystemNames`
showed scheduler before agronomy. The ordering is observable only by reading source, not
from any tool result. *runtime-probed.*

Settlement is real: paused orders are genuine work-order mutations and agronomy's write
is a genuine field mutation, neither notice-only. But the agent cannot distinguish a
same-tick fresh decision from a lagged one using the public surface. The new
`trafficableSourceTick` stamp is a partial disclosure improvement (now-fixed item), not
a cure for the lag.
