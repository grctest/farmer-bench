import { asRecord } from './format';
import type { PlanLine } from './season-plan';
import type { GameActionView } from './types';

// @lat: [[web-client#Web client#Game logic#Machine plan]]
export interface MachineChoice {
  readonly id: string;
  readonly name?: string;
  readonly condition?: number;
  readonly outOfService?: boolean;
  readonly repairTimeDays?: number;
  readonly engineHours?: number;
  readonly hoursUntilService?: number;
  readonly serviceDue?: boolean;
  readonly coldStartRiskPct?: number;
  readonly resaleValueCents?: number;
  readonly openJobQuoteCents?: number;
  readonly openJobConditionGain?: number;
  readonly openJobReadyDay?: number;
}

export function machineChoices(machines: readonly unknown[]): MachineChoice[] {
  return machines.map((raw, index) => {
    const record = asRecord(raw);
    const id =
      typeof record['machineId'] === 'string'
        ? record['machineId']
        : typeof record['id'] === 'string'
          ? record['id']
          : `machine-${index + 1}`;
    const jobs = Array.isArray(record['workshopJobs'])
      ? record['workshopJobs'].map(asRecord)
      : [];
    const openJob = jobs.find((entry) => entry['complete'] !== true);
    const numberValue = (value: unknown): number | undefined =>
      typeof value === 'number' && Number.isFinite(value) ? value : undefined;
    return {
      id,
      ...(typeof record['name'] === 'string' ? { name: record['name'] } : {}),
      ...(typeof record['condition'] === 'number'
        ? { condition: record['condition'] }
        : {}),
      ...(record['outOfService'] === true ? { outOfService: true } : {}),
      ...(typeof record['repairTimeDays'] === 'number'
        ? { repairTimeDays: record['repairTimeDays'] }
        : {}),
      ...(numberValue(record['engineHours']) === undefined
        ? {}
        : { engineHours: numberValue(record['engineHours']) as number }),
      ...(numberValue(record['hoursUntilService']) === undefined
        ? {}
        : {
            hoursUntilService: numberValue(
              record['hoursUntilService'],
            ) as number,
          }),
      ...(record['serviceDue'] === true ? { serviceDue: true } : {}),
      ...(numberValue(record['coldStartRiskPct']) === undefined
        ? {}
        : {
            coldStartRiskPct: numberValue(record['coldStartRiskPct']) as number,
          }),
      ...(numberValue(record['resaleValueCents']) === undefined
        ? {}
        : {
            resaleValueCents: numberValue(
              record['resaleValueCents'],
            ) as number,
          }),
      ...(openJob === undefined
        ? {}
        : {
            ...(numberValue(openJob['quoteCents']) === undefined
              ? {}
              : {
                  openJobQuoteCents: numberValue(
                    openJob['quoteCents'],
                  ) as number,
                }),
            ...(numberValue(openJob['conditionGain']) === undefined
              ? {}
              : {
                  openJobConditionGain: numberValue(
                    openJob['conditionGain'],
                  ) as number,
                }),
            ...(numberValue(openJob['readyDay']) === undefined
              ? {}
              : {
                  openJobReadyDay: numberValue(
                    openJob['readyDay'],
                  ) as number,
                }),
          }),
    };
  });
}

export interface MachinePlan {
  readonly lines: readonly PlanLine[];
  readonly warnings: readonly string[];
  readonly nextStep?: string;
}

export function machinePlan(
  machine: MachineChoice | undefined,
  action: GameActionView | undefined,
): MachinePlan {
  const lines: PlanLine[] = [];
  if (machine !== undefined) {
    lines.push({ label: 'Machine', value: machine.id });
    if (machine.name !== undefined) {
      lines.push({ label: 'Name', value: machine.name });
    }
    if (machine.condition !== undefined) {
      lines.push({
        label: 'Condition',
        value: `${machine.condition}%`,
        tone:
          machine.condition < 30
            ? 'danger'
            : machine.condition < 60
              ? 'warning'
              : 'success',
      });
    }
    if (machine.outOfService === true) {
      lines.push({ label: 'Status', value: 'out of service', tone: 'danger' });
    }
    if (machine.repairTimeDays !== undefined) {
      lines.push({
        label: 'Repair time',
        value: `${machine.repairTimeDays} days`,
      });
    }
    if (machine.hoursUntilService !== undefined) {
      lines.push({
        label: 'Next service',
        value: `${machine.hoursUntilService} h`,
        tone: machine.serviceDue === true ? 'danger' : 'warning',
      });
    }
    if (machine.coldStartRiskPct !== undefined && machine.coldStartRiskPct > 0) {
      lines.push({
        label: 'Cold-start risk',
        value: `${Math.round(machine.coldStartRiskPct)}%`,
        tone: machine.coldStartRiskPct >= 25 ? 'danger' : 'warning',
      });
    }
    if (machine.openJobQuoteCents !== undefined) {
      lines.push({
        label: 'Open workshop job',
        value: `$${(machine.openJobQuoteCents / 100).toFixed(2)}${
          machine.openJobConditionGain === undefined
            ? ''
            : ` · +${machine.openJobConditionGain}%`
        }${
          machine.openJobReadyDay === undefined
            ? ''
            : ` · ready day ${machine.openJobReadyDay}`
        }`,
      });
    }
  }
  if (action !== undefined) {
    lines.push({ label: 'Operation', value: action.label });
  }

  const warnings: string[] = [];
  if (machine?.condition !== undefined && machine.condition < 30) {
    warnings.push('Condition is critical; repair before fieldwork.');
  }
  if (machine?.outOfService === true) {
    warnings.push('Out of service: repair it before booking work.');
  }
  if (machine?.serviceDue === true) {
    warnings.push('Routine service is due; book it before the next pass.');
  }
  if (
    machine?.coldStartRiskPct !== undefined &&
    machine.coldStartRiskPct >= 25
  ) {
    warnings.push(
      'Cold-start risk is high: lay the machine up or buy winter diesel.',
    );
  }
  const id = action === undefined ? '' : `${action.id} ${action.toolName}`;
  if (/sell/i.test(id)) {
    warnings.push(
      'Check the resale quote and any outstanding loan before selling.',
    );
  }
  if (
    /repair|service|maintenance/i.test(id) &&
    (machine?.condition ?? 0) >= 80
  ) {
    warnings.push(
      'Condition is already high; repair may not be the best spend.',
    );
  }
  if (/buy/i.test(id)) {
    warnings.push('Check cash and dealer lead time before buying.');
  }

  const nextStep =
    machine === undefined
      ? undefined
      : machine.outOfService === true
        ? 'Repair or replace it.'
        : (machine.condition ?? 100) < 50
          ? 'Repair it soon or plan a replacement.'
          : 'Keep up the service schedule.';
  return { lines, warnings, ...(nextStep === undefined ? {} : { nextStep }) };
}
