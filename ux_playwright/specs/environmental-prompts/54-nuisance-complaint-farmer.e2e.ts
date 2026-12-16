import type { Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import {
  createSession,
  openOffice,
  stopSession,
  submitTurn,
} from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { noEngineIds } from '../../support/probes.ts';

/**
 * Neighbour nuisance complaints - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the neighbours desk with the roster and map,
 * the complaint inbox, the response dialog, the standing ledger and the market
 * terms card.
 *
 * Analysis (Partially supported): Partially supported - the Neighbours desk
 * shows a searchable relationship board, a standing strip, an unofficial
 * standings table and buyer standing, and the engine models complaint kinds,
 * proximity, standing multipliers and a bounded mitigation cost, but a
 * complaint is never a readable card and there is no response dialog, map or
 * market-terms card.
 *
 * Results (prompt_results/agent-environmental-readiness-v2/nuisance-complaint-farmer):
 * stages 1-7 audited; findings 0 critical, 0 high, 1 medium, 5 low - the
 * six-kind taxonomy, standing mutation (NAV at 400c/point) and priced
 * mitigation are wired, but event complaints mostly target the first neighbour
 * (NC-01), repeats collapse under a 7-day dedup (NC-02) and only an aggregate
 * count is persisted per neighbour (NC-04).
 */
const prompt = loadPrompt('environmental-prompts/54-nuisance-complaint-farmer.md');

/** Read the community report through the API (read-only, phase *). */
async function community(page: Page): Promise<Record<string, unknown>> {
  const request = page.request;
  const { sessionId } = await createSession(request);
  try {
    const result = await submitTurn(request, sessionId, [
      { name: 'get_community', args: {} },
    ]);
    expect(result.ok, `get_community answers: ${result.code}`).toBe(true);
    return (result.results[0]?.details ?? {}) as Record<string, unknown>;
  } finally {
    await stopSession(request, sessionId);
  }
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('The roster shows neighbours with distance, standing and history.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Neighbours');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // The standing strip is real: relationships ordered by standing, lowest
    // first (neighbours-desk.tsx:364-374).
    await expect(office.getByText('Standing strip')).toBeVisible();
    // Engine authority (stage 1): the report publishes name, distance,
    // bearing, standing, band, complaint count and sensitivity per neighbour.
    const report = await community(page);
    const neighbours = (report['neighbours'] ?? []) as readonly Record<
      string,
      unknown
    >[];
    expect(neighbours.length, 'the farm has neighbours').toBeGreaterThan(0);
    const first = neighbours[0] ?? {};
    expect(typeof first['name'], 'the neighbour has a name').toBe('string');
    expect(typeof first['distanceKm'], 'the distance is published').toBe('number');
    expect(typeof first['standing'], 'standing is published').toBe('number');
    expect(typeof first['band'], 'the standing band is published').toBe('string');
    expect(typeof first['complaints'], 'the complaint count is published').toBe(
      'number',
    );
    test.fail(
      true,
      'gap: roster rows are a raw id plus a score - the name, distance, bearing, sensitive-crop and water-body flags the engine publishes are dropped, and there is no per-neighbour history (neighbours-desk.tsx:176-192; community.ts:59-73); only an aggregate count is persisted (NC-04)',
    );
    await expect(office.getByText(/km\b/).first()).toBeVisible();
    await expect(office.getByText(/history/i).first()).toBeVisible();
  });

  test('Complaints include odour, runoff, noise and trespass, each with a source and date.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Neighbours');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Standing strip')).toBeVisible();
    const report = await community(page);
    expect(
      Array.isArray(report['complaintRecords']),
      'the engine publishes complaint records',
    ).toBe(true);
    test.fail(
      true,
      'gap: complaints are reduced to a count chip and a hint sentence - there is no complaint inbox card with kind, source and date, and the engine complaint chain is never projected (neighbours-desk.tsx:243-245; community.ts:1216-1285); the taxonomy publishes drift, odour, runoff, noise, trespass and crop_damage (stage 2), and a fixed 7-day dedup hides repeats (NC-02)',
    );
    for (const kind of [/odour/i, /runoff/i, /noise/i, /trespass/i]) {
      await expect(office.getByText(kind).first()).toBeVisible();
    }
    await expect(office.getByText(/source/i).first()).toBeVisible();
    await expect(office.getByText(/day \d+|date/i).first()).toBeVisible();
  });

  test('Standing changes feed at least one visible market term.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Neighbours');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Standing strip')).toBeVisible();
    // Standing is real economics: it is banded 0-100 and priced into NAV at
    // 400c per point away from the neutral 50 (stage 4).
    const report = await community(page);
    expect(typeof report['averageStanding']).toBe('number');
    expect(typeof report['band']).toBe('string');
    test.fail(
      true,
      'gap: standing is not linked to any visible market term - the multiplier is engine math and no buyer or contract line says which term moved because of standing (community.ts:150-156); the spray standing multiplier is explicitly advisory, settlementInput: false (NC-03)',
    );
    await expect(
      office.getByText(/market term|local terms/i).first(),
    ).toBeVisible();
    await expect(office.getByText(/multiplier|x\d\.\d+/i).first()).toBeVisible();
  });

  test('Complaint sources are spatially plausible on the map or roster.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Neighbours');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Standing strip')).toBeVisible();
    const report = await community(page);
    const first = ((report['neighbours'] ?? []) as readonly Record<
      string,
      unknown
    >[])[0];
    expect(first?.['bearing'], 'the bearing is published').toBeDefined();
    test.fail(
      true,
      'gap: there is no complaint map pin or roster distance ring - distanceKm and bearing stay invisible even though the engine gates complaints on proximity (community.ts:701-740); catalog event complaints for odour, noise, trespass and crop damage target the first neighbour rather than the exposed one (NC-01)',
    );
    await expect(
      office.getByText(/distance ring|source pinned/i),
    ).toBeVisible();
    await expect(office.getByText(/\d+(\.\d+)? km/i).first()).toBeVisible();
  });

  test('Responses preview cost and standing effect before commit.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Neighbours');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Standing strip')).toBeVisible();
    // Engine authority (stage 3): an unknown complaint is refused, never
    // silently answered.
    const request = page.request;
    const { sessionId } = await createSession(request);
    try {
      const response = await submitTurn(request, sessionId, [
        {
          name: 'respond_to_complaint',
          args: { complaintId: 'NOTICE-DOES-NOT-EXIST' },
        },
      ]);
      expect(response.ok, 'an unknown complaint is refused').toBe(false);
      expect(response.code, 'the refusal names the unknown notice').toBe(
        'UNKNOWN_NOTICE',
      );
    } finally {
      await stopSession(request, sessionId);
    }
    test.fail(
      true,
      'gap: there is no complaint response dialog previewing a cost and a standing effect - only the generic action dialog around respond_to_complaint, whose complaintId field is free text; the mitigation cost derives from the kind default, not the notice magnitude (NC-06)',
    );
    await expect(office.getByText(/standing effect/i)).toBeVisible();
    await expect(office.getByText(/\$\d/).first()).toBeVisible();
  });

  test('Unpublished neighbour details stay unavailable rather than invented.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Neighbours');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Standing strip')).toBeVisible();
    test.fail(
      true,
      'gap: unpublished neighbour fields are silently omitted, so nothing distinguishes "unknown" from "zero"',
    );
    await expect(
      office.getByText(/distance.*(not published|unavailable)/i),
    ).toBeVisible();
  });

  test('No raw neighbour or complaint id appears; the neighbour is a picker and the amount is bounded to the cap.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Neighbours');
    test.fail(
      true,
      'gap: neighbour records are listed by raw id, and there is no response form with a neighbour picker or a capped amount (the donation cap is invisible on the desk)',
    );
    await noEngineIds(page);
    await expect(page.getByText(/remaining cap/i)).toBeVisible();
  });

  test('Each response option shows cost and standing effect before commit, and the market term is named.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Neighbours');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Standing strip')).toBeVisible();
    test.fail(
      true,
      'gap: no response options exist - only a priced mitigation is modelled (max(100, |default standing delta| x 100) cents), and it shows neither its cost nor its standing effect on its face (community.ts:1748-1850; NC-06)',
    );
    await expect(office.getByText(/mitigate/i).first()).toBeVisible();
    await expect(
      office.getByText(/standing now.*after|standing .*->/i).first(),
    ).toBeVisible();
    await expect(office.getByText(/market term/i).first()).toBeVisible();
  });

  test('The response ends in an in-dialog receipt with the standing delta, and the same complaint cannot be answered twice.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Neighbours');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Standing strip')).toBeVisible();
    test.fail(
      true,
      'gap: there is no response receipt with a standing delta and no guard against answering the same complaint twice - the complaint is not even selectable; the engine does consume the notice and replace it with COMPLAINT_RESPONDED (stage 3)',
    );
    await expect(office.getByText(/standing before.*after/i)).toBeVisible();
    await expect(
      office.getByText(/already responded|response recorded/i),
    ).toBeVisible();
  });

  test('The map has a list equivalent and standing is a word plus a bar, never colour alone.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Neighbours');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Standing strip')).toBeVisible();
    test.fail(
      true,
      'gap: there is no neighbour map and no list equivalent, and standing is a bare score rather than a five-band word plus a bar (neighbours-desk.tsx:406-460); the engine bands are ally/friendly/neutral/strained/hostile (stage 4)',
    );
    await expect(
      office.getByRole('progressbar', { name: /standing/i }).first(),
    ).toBeVisible();
    await expect(
      office.getByText(/ally|friendly|neutral|strained|hostile/i).first(),
    ).toBeVisible();
  });

  test('A test names the "money does not solve a water complaint" path and asserts the fix is offered instead.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Neighbours');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Standing strip')).toBeVisible();
    test.fail(
      true,
      'gap: there is no water-complaint response path - only mitigation is modelled, so a payment refusal and the offered fix are never rendered (community.ts:1748-1850)',
    );
    await expect(office.getByText(/will not accept a payment/i)).toBeVisible();
    await expect(
      office.getByRole('button', { name: /fix/i }).first(),
    ).toBeVisible();
  });
});
