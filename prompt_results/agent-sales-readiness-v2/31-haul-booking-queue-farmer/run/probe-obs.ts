/** Fixed-seed (seed 1) probe: observation and slot readouts vs the booking gate. */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '../../../../src/farmbench/runner/dispatcher.ts';
import { clockAtTick } from '../../../../src/farmbench/engine/clock.ts';
const run = await createRun({ seed: '1', spatial: { cellM: 10, gridEnabled: false, zonesEnabled: false } });
const session = createSession(run);
(session as any).run = { ...session.run, state: { ...session.run.state, clock: clockAtTick((200-1)*4) } };
const obs: any = await invokeTool(session, 'get_observation', {}, 'x');
const slots: any = await invokeTool(session, 'get_elevator_slots', { day: 200 }, 'y');
const sched: any = await invokeTool(session, 'schedule_delivery', { dest: 'elevator', bushels: 1000 }, 'z');
const sched2: any = await invokeTool(session, 'schedule_delivery', { dest: 'elevator', bushels: 500 }, 'w');
console.log(JSON.stringify({
  obsElevator: obs.data?.sales?.elevator,
  slots: { code: slots.code, data: slots.data },
  schedule1000: { code: sched.code, data: sched.data },
  schedule500: { code: sched2.code, data: sched2.data },
}, null, 2));
