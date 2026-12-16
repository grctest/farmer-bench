import type { Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import {
  createSession,
  openOffice,
  stopSession,
  submitTurn,
} from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { noEngineIds, noOverflow360 } from '../../support/probes.ts';

/**
 * Grain-bin dust-fire farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Bin card on the Crop desk, the Bin
 * safety panel, the Enter bin dialog with its gate checklist, the Aeration
 * card, the Dryer batch card, and the Night alert in the inbox. The first time
 * a bin crosses the index threshold, a guided suggestion card teaches cooling
 * before it ever offers entry.
 *
 * Analysis (Partially supported): Partially supported - the engine enforces the
 * confined-space gates, computes a dust-fire index against the 60 threshold,
 * prices the worst-case entry loss and records denials, and the storage desk
 * shows a lot passport with moisture, temperature, RH, wet hours, mycotoxin
 * risk and silo heating, but no dust-fire gauge, gate checklist, entry dialog,
 * aeration projection or in-dialog ticket reaches the dashboard.
 *
 * Results (prompt_results/agent-environmental-readiness-v2/grain-bin-dust-fire-farmer):
 * stages 1-7 audited; findings 0 critical, 0 high, 4 medium, 4 low - the score,
 * hard gate, 10% + 2% loss and smoke grade are wired, but the score is a
 * mycotoxin proxy that dry grain can never trip (GBF-01), the oxygen gate has no
 * writer so it can never deny (GBF-02), and no spontaneous Night fire exists
 * (GBF-03).
 */
const prompt = loadPrompt('environmental-prompts/51-grain-bin-dust-fire-farmer.md');

interface BinSafetyView {
  readonly entrySafety: Record<string, unknown>;
  readonly lots: readonly Record<string, unknown>[];
}

/** Read the bin safety projection through the API (read-only, phase *). */
async function binSafety(page: Page): Promise<BinSafetyView> {
  const request = page.request;
  const { sessionId } = await createSession(request);
  try {
    const result = await submitTurn(request, sessionId, [
      { name: 'get_bin_safety_status', args: {} },
    ]);
    expect(result.ok, `get_bin_safety_status answers: ${result.code}`).toBe(
      true,
    );
    const details = (result.results[0]?.details ?? {}) as Record<string, unknown>;
    return {
      entrySafety: (details['entrySafety'] ?? {}) as Record<string, unknown>,
      lots: (details['lots'] ?? []) as readonly Record<string, unknown>[],
    };
  } finally {
    await stopSession(request, sessionId);
  }
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('The bin card shows moisture, temperature, RH, the dust-fire index with its 60 threshold, wet-holding hours and spoilage, all with units.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Storage');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Storage status')).toBeVisible();
    // Engine authority (stage 1/2): the projection carries the bounded score,
    // advisory above 40 and loss risk above 60, per lot.
    const safety = await binSafety(page);
    expect(safety['lots'].length, 'the farm holds grain lots').toBeGreaterThan(0);
    for (const lot of safety['lots']) {
      expect(typeof lot['binDustFireRisk']).toBe('number');
      expect(typeof lot['advisory'], 'the advisory flag is published').toBe(
        'boolean',
      );
      expect(typeof lot['lossRisk'], 'the 60-threshold flag is published').toBe(
        'boolean',
      );
    }
    test.fail(
      true,
      'gap: the Storage desk has no dust-fire index gauge with a 60 threshold, wet-holding hours limit or spoilage bushels on a bin card (binSafetyStatus is never read by a component); the score is a mycotoxin proxy, so a dry dusty bin scores 0 (GBF-01)',
    );
    await expect(office.getByText(/dust-fire index/i)).toBeVisible();
    await expect(office.getByText(/60/).first()).toBeVisible();
    await expect(office.getByText(/wet-holding/i).first()).toBeVisible();
    await expect(office.getByText(/spoilage/i).first()).toBeVisible();
  });

  test('The entry dialog lists every gate with pass, fail or assumed and a plain reason, and an assumed oxygen value is visually distinct from a probe reading.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Storage');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Storage status')).toBeVisible();
    const safety = await binSafety(page);
    expect(safety.entrySafety['oxygenPct'], 'the oxygen gate input exists').toBeDefined();
    expect(safety.entrySafety['oxygenSource']).toBeDefined();
    expect(safety.entrySafety['harnessUsed']).toBeDefined();
    expect(safety.entrySafety['standbyObserver']).toBeDefined();
    test.fail(
      true,
      'gap: there is no Enter bin dialog and no five-gate checklist (oxygen, crust, harness, standby observer, certification) with pass/fail/assumed states and reasons (bin-entry.ts:63-129); the oxygen gate can never fail because nothing writes a probe reading (GBF-02)',
    );
    await expect(office.getByText(/oxygen reading/i)).toBeVisible();
    await expect(office.getByText(/fall harness/i)).toBeVisible();
    await expect(office.getByText(/assumed/i).first()).toBeVisible();
  });

  test('A player-supplied oxygen, harness, observer or "not crusted" claim is never shown as accepted.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Storage');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Storage status')).toBeVisible();
    // The engine ignores and echoes caller attestations (stage 3); the oxygen
    // input is the safe-air default because no tool writes one.
    const safety = await binSafety(page);
    expect(
      safety.entrySafety['oxygenSource'],
      'no probe writer: the engine assumes fresh air',
    ).toBe('engine_safe_air_default');
    test.fail(
      true,
      'gap: no entry form exists that could accept a player claim, so the game cannot show that recorded checks override typed claims (bin-entry.ts:104-108,120-127)',
    );
    await expect(office.getByText(/claim/i).first()).toBeVisible();
    await expect(office.getByText(/recorded check/i)).toBeVisible();
  });

  test('The index readout is labelled advisory with its probe timestamp, and a stale reading says it is stale.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Storage');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Storage status')).toBeVisible();
    const safety = await binSafety(page);
    expect(
      safety['lots'].every((lot) => typeof lot['advisory'] === 'boolean'),
      'the engine labels the score advisory',
    ).toBe(true);
    test.fail(
      true,
      'gap: no dust-fire index readout exists, so it carries neither an advisory label, a probe timestamp nor a stale marker; the lot atmosphere is stamped on first entry and never refreshed (GBF-05)',
    );
    await expect(
      office.getByText(/dust-fire index.*advisory|advisory.*dust-fire/i),
    ).toBeVisible();
    await expect(office.getByText(/stale/i).first()).toBeVisible();
  });

  test('Aeration and drying preview their cost and projected index, and the settled index is posted afterwards.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Storage');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Storage status')).toBeVisible();
    test.fail(
      true,
      'gap: there is no Aeration card or Dryer batch card - the manage_storage form has no fan-hours field and exposes neither the equilibrium moisture nor a projected index (action-fields.ts:715-728); aeration does settle moisture and clears the wet clock, but only after the call (stage 5)',
    );
    await expect(office.getByText(/fan hours/i)).toBeVisible();
    await expect(office.getByText(/projected index/i)).toBeVisible();
    await expect(office.getByText(/settled index/i)).toBeVisible();
  });

  test('An entry above the threshold previews the 10% value and 2% bushel loss and the smoke_damaged regrade, and the ticket reconciles afterward.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Storage');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Storage status')).toBeVisible();
    test.fail(
      true,
      'gap: no high-risk entry preview exists - the loss settles inside recordBinEntry with no pre-entry number or acknowledgement, and no ticket reconciles it (bin-entry.ts:393-450); the settled shares are 10% of lot value and 2% of bushels plus a smoke_damaged grade, with no cooldown between entries (GBF-06)',
    );
    await expect(office.getByText(/10% of (the lot|value)/i)).toBeVisible();
    await expect(office.getByText(/2% of bushels/i)).toBeVisible();
    await expect(office.getByText(/smoke_damaged/)).toBeVisible();
  });

  test('Denied entries stay in the journal with the enabling action.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Storage');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Storage status')).toBeVisible();
    test.fail(
      true,
      'gap: no entry denial flow exists with the failed gate and its enabling action in the journal - a denial records a BIN_ENTRY_DENIED notice naming manage_storage, not the incident the tool description promises, and the notice carries no enablingTool (GBF-04)',
    );
    await expect(office.getByText(/enabling action/i)).toBeVisible();
  });

  test('Where the engine publishes a separate oilseed threshold, the card shows it; where it does not, the card shows an honest "not available for this lot" instead of a guess.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Storage');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Storage status')).toBeVisible();
    test.fail(
      true,
      'gap: the oilseed flag is printed but no bin card publishes an oilseed threshold or an honest "not available for this lot" state',
    );
    await expect(office.getByText(/not available for this lot/i)).toBeVisible();
  });

  test('No raw bin, lot or worker id appears; bins, lots, observers and PPE are pickers with human labels.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Storage');
    test.fail(
      true,
      'gap: the Storage desk lists records by raw id, and there is no entry dialog with bin, lot, observer and PPE pickers',
    );
    await noEngineIds(page);
    await expect(page.getByText(/lot picker|observer picker/i)).toBeVisible();
  });

  test('Every number on the bin card and entry dialog is unit-labelled and bounded, projections are tagged estimates, and a stale probe says so.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Storage');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Storage status')).toBeVisible();
    test.fail(
      true,
      'gap: there is no dust-fire index card or entry dialog, so units, bounds, estimate tags and stale-probe copy cannot be checked; the score itself is bounded 0-100 (stage 2)',
    );
    await expect(
      office.getByText(/dust-fire.*estimate|estimate.*dust-fire/i),
    ).toBeVisible();
    await expect(
      office.getByText(/probe .*old|last reading .*ago/i),
    ).toBeVisible();
  });

  test('The entry dialog is one shell with a Review step and an in-dialog ticket or refusal stage, and Confirm is impossible without the acknowledgement above the threshold.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Storage');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Storage status')).toBeVisible();
    test.fail(
      true,
      'gap: there is no Enter bin shell with a Review step, a ticket/refusal stage or an acknowledgement gate above the threshold',
    );
    await expect(office.getByRole('button', { name: 'Review' })).toBeVisible();
    await expect(office.getByText(/acknowledg/i).first()).toBeVisible();
  });

  test('At 360 px the dialog has no horizontal overflow and the gate rows are 44 px targets.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: no entry dialog exists, so its 360 px layout and the gate-row target size cannot be verified',
    );
    await startFarm(page);
    await openOffice(page, 'Storage');
    await noOverflow360(page, { dialog: true });
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/standby observer/i)).toBeVisible();
  });

  test('A test names the assumed-oxygen case and asserts it never renders as "safe".', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Storage');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Storage status')).toBeVisible();
    // Engine authority (stage 1/3): with no probe writer the oxygen source is
    // the safe-air default, never a measured reading.
    const safety = await binSafety(page);
    expect(safety.entrySafety['oxygenSource']).toBe('engine_safe_air_default');
    test.fail(
      true,
      'gap: there is no assumed-oxygen row - the "no probe reading on record - assuming fresh air" case is never rendered',
    );
    await expect(office.getByText(/assuming fresh air/i)).toBeVisible();
    await expect(office.getByText(/^safe$/i)).toHaveCount(0);
  });
});
