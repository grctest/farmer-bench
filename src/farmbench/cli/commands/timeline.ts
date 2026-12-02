/** Replays a saved run and checks the regenerated state against its recorded result. */
import { summarizeRecordedEvents } from '../../engine/events.ts';
import { decodeJsonArtifact } from '../../persistence/persisted-json.ts';
import { buildFullReplayTimeline } from '../../runner/replay-cursor.ts';
import {
  isTranscriptTimelineEntry,
  storeTranscriptFingerprint,
  type TranscriptTimelineEntry,
} from '../../runner/timeline.ts';
import { SingleRunError, withSingleRun } from '../with-single-run.ts';

// @lat: [[cli-commands#CLI commands#Replay, timeline, and diff]]
/** Replays a saved run and checks the regenerated state against its recorded result. */
export async function runTimeline(
  dir: string,
  writeOutput: (text: string) => void,
  writeError: (text: string) => void,
): Promise<number> {
  try {
    return await withSingleRun(
      dir,
      { readonly: true },
      'timeline',
      async (store, runId) => {
        const run = store.readRun(runId);
        const dayLogs = store.listDayLogs(runId).map((entry) => ({
          day: entry.day,
          phase: entry.phase,
          tick: entry.tick,
          payload: decodeJsonArtifact(
            entry.payload,
            `day log ${runId}:${entry.day}/${entry.phase}`,
          ),
          seq: entry.seq,
        }));
        const storedTranscript = store.listTranscriptEntries(runId);
        const providerTurns = store.listProviderTurns(runId);
        const eventEvidence = store.listEventEvidenceWithSeq?.(runId);
        const events =
          eventEvidence?.map(({ event }) => event) ?? run?.state.events ?? [];
        const eventInputs =
          eventEvidence?.map(({ event, seq }) => ({ event, seq })) ?? events;
        // Transcript plumbing: an optional transcript.json beside the run feeds
        // the chronological timeline; when absent, the transcript persisted
        // alongside phase commits is used instead. Event summaries use
        // summarizeRecordedEvents.
        const transcriptPath = `${dir}/transcript.json`;
        let transcriptEntries: readonly TranscriptTimelineEntry[] = [];
        let transcriptSource: 'file' | 'store' | null = null;
        let transcriptWarning: string | undefined;
        try {
          const raw = await Bun.file(transcriptPath).json();
          if (Array.isArray(raw) && raw.every(isTranscriptTimelineEntry)) {
            transcriptEntries = raw;
            if (transcriptEntries.length > 0) transcriptSource = 'file';
          } else {
            transcriptWarning =
              'transcript.json is not an array of transcript timeline entries';
          }
        } catch (error) {
          transcriptEntries = [];
          transcriptWarning =
            error instanceof Error ? error.message : String(error);
        }
        if (transcriptSource === null) {
          const { clockAtTick } = await import('../../engine/clock.ts');
          transcriptEntries = storedTranscript.map((entry) => {
            const clock = clockAtTick(entry.tick);
            return {
              tick: entry.tick,
              yearIndex: clock.yearIndex,
              day: clock.day,
              phase: entry.phase,
              round: entry.round,
              promptFingerprint: storeTranscriptFingerprint(entry),
              toolCalls: [...entry.toolCalls],
              errorCode: entry.errorCode,
              seq: entry.seq,
            };
          });
          if (transcriptEntries.length > 0) transcriptSource = 'store';
        }
        const timeline = buildFullReplayTimeline({
          dayLogs,
          events: eventInputs,
          transcript: transcriptEntries,
        });
        const eventSummaries = summarizeRecordedEvents(events);
        writeOutput(
          JSON.stringify(
            {
              kind: 'run_timeline',
              schemaVersion: 1,
              runId,
              timeline,
              eventSummaries,
              providerTurns,
              ...(transcriptWarning === undefined ? {} : { transcriptWarning }),
              ...(transcriptSource === null
                ? {}
                : transcriptSource === 'file'
                  ? {
                      transcriptPath,
                      transcriptRounds: transcriptEntries.length,
                    }
                  : {
                      transcriptSource: 'store',
                      transcriptRounds: transcriptEntries.length,
                    }),
            },
            null,
            2,
          ),
        );
        return 0;
      },
    );
  } catch (error) {
    if (error instanceof SingleRunError) {
      writeError(error.message);
      return 1;
    }
    writeError(error instanceof Error ? error.message : 'Run timeline failed.');
    return 1;
  }
}
