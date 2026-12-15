import { useEffect, useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import {
  readTelemetry,
  summarizeTelemetry,
  type TelemetrySnapshot,
} from '@/game/telemetry';

// @lat: [[operator-dashboard#Web client#Components#Telemetry card]]
/**
 * Development-only view of the local session instrumentation. Re-reads when
 * `refreshKey` changes; nothing here is sent off the machine.
 */
export function TelemetryCard({
  sessionId,
  refreshKey,
}: {
  sessionId: string;
  refreshKey: number;
}) {
  const [snapshot, setSnapshot] = useState<TelemetrySnapshot | undefined>();
  useEffect(() => {
    setSnapshot(readTelemetry(sessionId));
  }, [sessionId, refreshKey]);
  if (snapshot === undefined) return null;
  const rows = summarizeTelemetry(snapshot);
  return (
    <Card>
      <CardContent className="space-y-1 py-3 text-xs">
        <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
          Session telemetry · local only
        </p>
        {rows.length === 0 ? (
          <p className="text-muted-foreground">No events recorded yet.</p>
        ) : (
          <dl className="grid grid-cols-2 gap-x-3 gap-y-0.5">
            {rows.map((row) => (
              <div key={row.label} className="contents">
                <dt className="text-muted-foreground">{row.label}</dt>
                <dd className="text-right tabular-nums">{row.value}</dd>
              </div>
            ))}
          </dl>
        )}
      </CardContent>
    </Card>
  );
}
