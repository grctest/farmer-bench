import type { ReactElement } from 'react';

/** Provider choices, disabling live providers without configured credentials. */
function ProviderOptions({
  unavailable,
}: {
  readonly unavailable: (value: string) => boolean;
}): ReactElement {
  return (
    <>
      <option value="mock">mock</option>
      <option value="scripted">scripted</option>
      <option value="openrouter" disabled={unavailable('openrouter')}>
        openrouter{unavailable('openrouter') ? ' (not configured)' : ''}
      </option>
      <option value="opencode" disabled={unavailable('opencode')}>
        opencode{unavailable('opencode') ? ' (not configured)' : ''}
      </option>
      <option value="ollama">ollama</option>
    </>
  );
}

/** Provider selector plus a pointer to Settings when credentials are missing. */
export function ProviderField({
  provider,
  onChange,
  unavailable,
}: {
  readonly provider: string;
  readonly onChange: (provider: string) => void;
  readonly unavailable: (value: string) => boolean;
}): ReactElement {
  return (
    <>
      <label className="block text-sm">
        <span className="mb-1 block text-muted-foreground">Provider</span>
        <select
          className="w-full rounded border bg-background px-2 py-1"
          value={provider}
          onChange={(event) => onChange(event.target.value)}
        >
          <ProviderOptions unavailable={unavailable} />
        </select>
      </label>
      {unavailable(provider) ? (
        <p className="text-xs text-muted-foreground">
          No credentials for this provider.{' '}
          <a className="underline" href="/settings">
            Configure it in Settings
          </a>
          .
        </p>
      ) : null}
    </>
  );
}
