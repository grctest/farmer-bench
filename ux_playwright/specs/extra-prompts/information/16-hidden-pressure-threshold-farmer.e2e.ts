import { expect, sharedChecks, startFarm, test } from '../../../support/fixtures.ts';
import {
  createSession,
  openOffice,
  sessionDetail,
  stopSession,
} from '../../../support/flows.ts';
import { loadPrompt } from '../../../support/prompts.ts';

/**
 * Hidden-pressure-threshold farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the wildlife board in the farm desk, the
 * field scouting card, the threshold meter on the treatment dialog and the
 * scouting history drawer.
 *
 * Analysis (Partially supported): The Pest desk already publishes noisy
 * per-field wildlife signs with confidence, age and staleness, the species
 * cards carry the economic threshold and its break-even money line, and the
 * engine refuses below-threshold controls; but the meter the desk shows is the
 * advisory action threshold, the economic threshold is a bare three-decimal
 * number, there is no scouting history, and the treatment path never shows an
 * expected pressure reduction or a band-before/after receipt.
 *
 * Results (prompt_results/agent-extra-readiness/information/hidden-pressure-threshold-farmer):
 * verdict ready-with-findings across 8 audited stages; findings 2 high (W1
 * get_wildlife_status publishes hidden-pressure-derived values, W2 the install
 * payback gate and result leak hidden pressure), 3 medium (W3 scouting reports
 * activation when nothing was recorded, W4 spray_field is not connected to
 * vertebrate pressure, W5 damage cliff and fixed valuation), 2 low (W6, W7).
 * The seeded wildlife stream, noisy sightings and the economic-threshold gate
 * are real.
 */
const prompt = loadPrompt('extra-prompts/information/16-hidden-pressure-threshold-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Every sighting shows its source, confidence and age as a band, never a hidden count.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Pests');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Wildlife scouting')).toBeVisible();
    await expect(
      office
        .getByText(/No wildlife observation on any field|confidence \d+%/)
        .first(),
      'the board shows a sighting with its confidence or an honest empty state',
    ).toBeVisible();
    test.fail(
      true,
      'gap: a wildlife sighting prints the pressure as a raw number, names no source scout, and has no band words - only age and confidence chips',
    );
    await expect(
      office.getByText(/Pressure (low|watch|high|over threshold)/i).first(),
    ).toBeVisible();
  });

  test('The economic threshold is visible and explained in money terms.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Pests');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Break-even pressure').first()).toBeVisible();
    await expect(office.getByText(/\/acre/).first()).toBeVisible();
    await expect(
      office.getByText(/below it, controls cost more than the damage they prevent/i).first(),
    ).toBeVisible();
  });

  test('A treatment changes the pressure sign and the crop risk in the history.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Pests');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Wildlife controls')).toBeVisible();
    test.fail(
      true,
      'gap: the desk shows installed controls and species cards, but no scouting history records the pressure sign or crop risk before and after a treatment',
    );
    await expect(office.getByText(/Scouting history/i)).toBeVisible();
  });

  test('The same seed reproduces the same sightings and treatment decisions.', async ({
    page,
  }) => {
    const first = await createSession(page.request, { seed: 'ux-determinism' });
    const second = await createSession(page.request, { seed: 'ux-determinism' });
    try {
      const a = await sessionDetail(page.request, first.sessionId);
      const b = await sessionDetail(page.request, second.sessionId);
      expect(a.context?.session.day).toBe(b.context?.session.day);
      expect(a.context?.session.phase).toBe(b.context?.session.phase);
      expect(a.context?.finance?.cashCents).toBe(b.context?.finance?.cashCents);
      const wildlife = (
        records: readonly { readonly kind: string }[] | undefined,
      ) =>
        JSON.stringify(
          (records ?? []).filter((record) =>
            /wildlife|pest|scout/i.test(record.kind),
          ),
        );
      expect(
        wildlife(a.context?.records),
        'the same seed yields the same wildlife/pest records',
      ).toBe(wildlife(b.context?.records));
    } finally {
      await stopSession(page.request, first.sessionId);
      await stopSession(page.request, second.sessionId);
    }
  });

  test('No raw pressure value, hidden draw, tool name or JSON appears on the board, meter or history; the band is the most precise value shown.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Pests');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    const scouting = office
      .locator('[data-slot="card"]')
      .filter({ hasText: 'Wildlife scouting' })
      .first();
    await expect(scouting).toBeVisible();
    expect(
      await scouting.innerText(),
      'no JSON on the scouting board',
    ).not.toMatch(/[{[]\s*"[^"]+"\s*:/);
    test.fail(
      true,
      'gap: the scouting board publishes the raw pressure number, which is more precise than the band the prompt allows - W1/W2: fieldDamageFactor and the stale-sighting net-benefit figures are deterministic functions of the hidden draw and can be inverted',
    );
    await expect(scouting.getByText(/Pressure (low|watch|high)/i).first()).toBeVisible();
  });

  test('The threshold meter always shows the threshold in money and the current band in words, never colour alone.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Pests');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Wildlife controls')).toBeVisible();
    // The species card already publishes the economic line and its money value.
    await expect(office.getByText('Break-even pressure').first()).toBeVisible();
    test.fail(
      true,
      'gap: the threshold meter prints "pressure / threshold" as bare numbers with a status word, has no money label, and the treatment-pays line does not exist',
    );
    await expect(office.getByText(/treatment pays above this line/i)).toBeVisible();
  });

  test('The treatment dialog shows cost, threshold position and the labelled expected effect before commitment, and a receipt after.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Pests');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Wildlife controls')).toBeVisible();
    await expect(office.getByRole('columnheader', { name: 'Cost' }).first()).toBeVisible();
    test.fail(
      true,
      'gap: installing a control opens the generic action dialog; no threshold position or labelled expected pressure reduction is shown before commitment, and no treatment receipt follows',
    );
    await expect(office.getByText(/expected pressure (reduction|drop)/i)).toBeVisible();
  });

  test('With no sighting the board says "not scouted" rather than "low", and a disabled treatment states why.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Pests');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Wildlife controls')).toBeVisible();
    test.fail(
      true,
      'gap: the empty board says "No wildlife observation on any field" rather than "not scouted", and a disabled Install explains itself only in a title tooltip',
    );
    await expect(office.getByText(/not scouted/i)).toBeVisible();
  });

  test('A test names the determinism and no-leak rule: the same seed reproduces the same band, and no player surface contains the raw draw.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Pests');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    const scouting = office
      .locator('[data-slot="card"]')
      .filter({ hasText: 'Wildlife scouting' })
      .first();
    expect(
      await scouting.innerText(),
      'no hidden draw or seed is printed on the board',
    ).not.toMatch(/hidden draw|seeded pressure|true pressure/i);
    test.fail(
      true,
      'gap: the board shows a raw pressure number instead of a band, and no UI compares two same-seed runs to demonstrate reproducibility without leaking the draw - W1 shows the hidden pressure is recoverable from published derived values',
    );
    await expect(office.getByText(/same seed/i)).toBeVisible();
  });
});
