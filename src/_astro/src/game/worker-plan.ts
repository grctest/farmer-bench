import { asRecord } from './format';

export interface WorkerChoice {
  readonly id: string;
  readonly name: string;
  readonly role?: string;
  readonly skill?: number;
  readonly wageCentsPerHour: number;
  readonly fatigue: number;
  readonly flags: readonly string[];
}

export function workerChoices(workers: readonly unknown[]): WorkerChoice[] {
  return workers.map((raw, index) => {
    const record = asRecord(raw);
    const id =
      typeof record['workerId'] === 'string'
        ? record['workerId']
        : typeof record['id'] === 'string'
          ? record['id']
          : `worker-${index + 1}`;
    const flags: string[] = [];
    if (record['injured'] === true) flags.push('injured');
    if (record['ill'] === true) flags.push('ill');
    if (
      typeof record['timeOffDays'] === 'number' &&
      record['timeOffDays'] > 0
    ) {
      flags.push(`leave ${record['timeOffDays']}d`);
    }
    return {
      id,
      name: typeof record['name'] === 'string' ? record['name'] : id,
      ...(typeof record['role'] === 'string' ? { role: record['role'] } : {}),
      ...(typeof record['skill'] === 'number'
        ? { skill: record['skill'] }
        : {}),
      wageCentsPerHour:
        typeof record['wageCentsPerHour'] === 'number'
          ? record['wageCentsPerHour']
          : 0,
      fatigue: typeof record['fatigue'] === 'number' ? record['fatigue'] : 0,
      flags,
    };
  });
}

export interface TaskWageEstimate {
  readonly baseCents: number;
  readonly overtime: boolean;
  readonly warnings: readonly string[];
}

/** Base-wage estimate; the engine owns modifiers, caps and actual pay. */
export function taskWageEstimate(
  worker: WorkerChoice | undefined,
  hours: number,
): TaskWageEstimate {
  const baseCents = Math.round((worker?.wageCentsPerHour ?? 0) * hours);
  const warnings: string[] = [];
  if (hours > 8) warnings.push('overtime may apply above 8 hours');
  if (worker !== undefined && worker.fatigue >= 70) {
    warnings.push('fatigued: hours may be capped or refused');
  }
  if (worker !== undefined && worker.flags.length > 0) {
    warnings.push(`${worker.flags.join(', ')}: check availability`);
  }
  return { baseCents, overtime: hours > 8, warnings };
}
