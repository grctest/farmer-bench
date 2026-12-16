import type { Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import {
  createSession,
  openOffice,
  openTray,
  runAction,
  stopSession,
  submitTurn,
} from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../support/probes.ts';

/**
 * Seasonal predation farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Animals desk predation card, the Housing
 * panel, the Hygiene row, the Calendar strip, Predation event cards, and the
 * season recap.
 *
 * Analysis (Partially supported): the engine models seeded seasonal predator
 * bands, priced controls, guardian dogs, barn hygiene, introduction
 * multipliers and attributed nightly losses, and the herd page publishes the
 * band with the measured protection and recovery steps, but there is no
 * predation card, calendar strip, shelter or control dialog, nightly loss list
 * or year recap, and manage_predation is absent from the guided catalog.
 *
 * Results (prompt_results/agent-environmental-readiness-v2/seasonal-predation-farmer):
 * Partially ready - seasonal bands, event flags, hygiene rounds and kills are
 * real; findings 1 high, 4 medium, 3 low (P30-H1..P30-L3).
 */
const prompt = loadPrompt('environmental-prompts/30-seasonal-predation-farmer.md');

/** One engine session for authority checks; always stopped. */
async function engineSession(
  page: Page,
  run: (sessionId: string) => Promise<void>,
): Promise<void> {
  const { sessionId } = await createSession(page.request);
  try {
    await run(sessionId);
  } finally {
    await stopSession(page.request, sessionId);
  }
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('The predation card shows the season, band, exposure and shelter status together.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('group', { name: /^Herd / }).first(),
    ).toBeVisible();
    // Results layer: a predation band is published per herd.
    await engineSession(page, async (sessionId) => {
      const status = await submitTurn(page.request, sessionId, [
        { name: 'get_herd_status' },
      ]);
      expect(status.ok).toBe(true);
      expect(
        JSON.stringify(status),
        'the herd read carries a predation band',
      ).toMatch(/predation|predator/i);
    });
    test.fail(
      true,
      'gap: the Protection panel is buried on the herd page, shows text rows only and exists only when the herd has a predation projection; there is no predation card with season, band, exposure and shelter together (P30-M1: the risk draw is phase-dependent; P30-M2: the two band readouts disagree)',
    );
    await expect(office.getByText(/predator band/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('An introduction event names its multiplier and the herds it affects.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Animals', exact: true }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the hygiene/carcass introduction multiplier is applied invisibly and PREDATION_EVENT notices appear only in the generic journal/inbox - no card names what arrived, its multiplier and the herds it touches (P30-M3: hygiene credit for disease introduction is clamped at 1)',
    );
    await expect(
      office.getByText(/predator.*multiplier|multiplier.*predator/i),
    ).toBeVisible({ timeout: 2_000 });
  });

  test('Night shelter shows cost and duration and changes the exposure value.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Animals', exact: true }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: manage_predation has no guided verb and there is no shelter dialog, so no nightly cost or duration is shown and no exposure value can change (P30-L3: duplicate controls stack without a guard; P30-M4: the event cap silently disables Night predation)',
    );
    await expect(office.getByText(/night shelter/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('Every morning loss names its cause and the event behind it.', async ({
    page,
  }) => {
    await startFarm(page);
    await openTray(page, 'Journal');
    await expect(
      page.getByRole('region', { name: /Journal turns/ }),
    ).toBeVisible();
    test.fail(
      true,
      "gap: the kill notice reads 'Fox kill on HERD-1' with no exposure context, no band at the time and no next action - there is no morning loss list (P30-H1: a kill removes head but not book value or a write-off; P30-L1: realized loss is persisted but never published)",
    );
    await expect(page.getByText(/predation loss/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('The recap compares losses against the calendar bands.', async ({
    page,
  }) => {
    await startFarm(page);
    await openTray(page, 'Journal');
    await expect(
      page.getByRole('region', { name: /Journal turns/ }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the season recap has no predation panel comparing losses with the calendar bands, and peakDay/daysToPeak are never rendered as a calendar',
    );
    await expect(page.getByText(/calendar band/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('Herd, barn, paddock and fence type are pickers; shelter nights and cost are bounded and shown before booking.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Animals', exact: true }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no night-shelter booking form with herd and barn pickers, and no fence-type select with bounded nights and cost',
    );
    await expect(office.getByLabel(/fence type/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('A full or unavailable barn is disabled with its reason and occupants listed.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Housing capacity').first()).toBeVisible();
    test.fail(
      true,
      'gap: the housing card shows head occupancy, but there is no barn picker with a disabled full barn, its reason and its occupants listed',
    );
    await expect(office.getByText(/occupants/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test("Night shelter's receipt shows nights covered, cost and exposure before → after, and every morning loss names its cause.", async ({
    page,
  }) => {
    await startFarm(page);
    const receipt = await runAction(page);
    expect(receipt.length, 'the receipt should say something').toBeGreaterThan(
      0,
    );
    test.fail(
      true,
      'gap: the generic receipt reports the tool result - it counts no nights covered, no cost and no exposure before → after, and no morning loss attribution exists',
    );
    expect(receipt, 'the receipt should count the nights covered').toMatch(
      /nights covered/i,
    );
  });

  test('The predation card at 360 px has no horizontal overflow, and shelter, clean and fence are 44 px targets.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Animals', exact: true }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there are no shelter, clean or fence controls on a predation card, so their 44 px targets cannot be checked',
    );
    await noOverflow360(page, { dialog: true });
    await expect(page.getByRole('button', { name: /fence/i })).toBeVisible({
      timeout: 2_000,
    });
  });

  test('Axe reports no serious or critical violations with the shelter dialog open.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Animals', exact: true }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no shelter dialog to open, so axe cannot be run against it',
    );
    await axeClean(page, { dialog: true });
    await expect(
      office.getByRole('region', { name: /shelter/i }),
    ).toBeVisible({ timeout: 2_000 });
  });
});
