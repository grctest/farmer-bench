# Work scheduling

Work orders are the single mutation path for field and livestock operations, advanced by a capacity-bounded scheduler.

Agents create orders through tools; the scheduler decides who works next, with equipment, certification, and daylight limits. See [[machinery-labor]] for resources and [[tools#Dispatcher sessions]] for how orders are queued.

## Work orders

A work order tracks operation, field or zone, progress, status, and resume conditions.

[[src/farmbench/engine/scheduler/work-orders.ts#WORK_ORDER_OPERATIONS]] enumerates supported operations and [[src/farmbench/engine/scheduler/work-orders.ts#WorkOrderState]] is the record. [[src/farmbench/engine/scheduler/work-orders.ts#createWorkOrder]] builds one, [[src/farmbench/engine/scheduler/work-orders.ts#advanceWorkOrder]] makes progress, and [[src/farmbench/engine/scheduler/work-orders.ts#completeWorkOrder]] closes it. [[src/farmbench/engine/scheduler/work-orders.ts#sortWorkOrders]] fixes deterministic priority order.

## Coverage and zones

Coverage masks track which cells or zones are done, enabling partial completion.

[[src/farmbench/engine/scheduler/work-orders.ts#coverageGridForOrder]] and [[src/farmbench/engine/scheduler/work-orders.ts#rasterizeOrderCoverage]] build masks, bounded by [[src/farmbench/engine/scheduler/work-orders.ts#WORK_ORDER_MASK_CELL_CAP]]. [[src/farmbench/engine/scheduler/work-orders.ts#commitZone]] locks completed zones, and [[src/farmbench/engine/scheduler/work-orders.ts#isOrderCoverageComplete]] decides closure.

## Capacity

Crew, machines, and trucks bound how much work a phase can absorb.

[[src/farmbench/engine/scheduler/capacity.ts#CapacityResources]] holds the resource counts, and [[src/farmbench/engine/scheduler/capacity.ts#phaseCapacity]] derives per-phase availability. [[src/farmbench/engine/scheduler/capacity.ts#availableCrewHours]] and [[src/farmbench/engine/scheduler/capacity.ts#schedulableCrewSlots]] convert resources into schedulable slots.

## Scheduling loop

The scheduler assigns qualified operators, honors daylight, and supports preemption.

[[src/farmbench/engine/scheduler/index.ts#runScheduler]] runs the phase pass, using [[src/farmbench/engine/scheduler/index.ts#operatorQualifiedForOperation]] for certification gates and [[src/farmbench/engine/scheduler/work-orders.ts#selectNextQueuedOrder]] for order choice. [[src/farmbench/engine/scheduler/work-orders.ts#preemptForHigherPriority]] allows urgent work to take resources.

## Carry-over and resume

Paused or overdue orders carry forward with bounded auto-cancel and explicit resume rules.

[[src/farmbench/engine/scheduler/carry-over.ts#MACHINE_HOLD_DAYS]] and [[src/farmbench/engine/scheduler/carry-over.ts#AUTO_CANCEL_PAUSED_DAYS]] bound retention, while [[src/farmbench/engine/scheduler/carry-over.ts#setResumeConditions]] and [[src/farmbench/engine/scheduler/carry-over.ts#resumeConditionsMet]] encode why an order can restart.
