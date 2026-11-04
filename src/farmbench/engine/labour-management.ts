import type { WorkerState } from './labor.ts';

export function hireWorker(
  workers: readonly WorkerState[],
  worker: WorkerState,
): readonly WorkerState[] {
  return [...workers, worker];
}

export function setWorkerSchedule(
  workers: readonly WorkerState[],
  workerId: string,
  shiftHours: number,
): readonly WorkerState[] {
  return workers.map((worker) =>
    worker.id === workerId ? { ...worker, shiftHours } : worker,
  );
}

export function resignationRisk(fatigue: number, payLate: boolean): number {
  const base = fatigue / 100;
  return payLate ? Math.min(1, base + 0.25) : base;
}
