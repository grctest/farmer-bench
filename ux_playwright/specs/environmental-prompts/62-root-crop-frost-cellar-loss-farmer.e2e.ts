import type { Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import {
  createSession,
  openOffice,
  stopSession,
  submitTurn,
} from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../support/probes.ts';

/**
 * Root-crop frost cellar-loss farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Storage desk root-cellar card, the frost
 * night alert, the protection dialog, the lot detail with grade history, and
 * the sale ticket.
 *
 * Analysis (Partially supported): Partially supported. The Night pass really
 * does shrink, regrade and notice unprotected root lots on a sub-zero night,
 * and the Storage desk shows clamp condition, temperature and storability, but
 * no frost alert, exposure estimate, protection dialog or grade history exists
 * in Guided Farm.
 *
 * Results (prompt_results/agent-environmental-readiness-v2/root-crop-frost-cellar-loss-farmer):
 * stages 1-5 audited; findings 0 critical, 1 high, 4 medium, 3 low - the Night
 * writer really shrinks and regrades lots (0.5% per sub-zero degree, cap 5%),
 * but exposure is gated on a random frost event rather than temperature
 * (RC-1), protection is a label with free caller cellar readings (RC-4/RC-5)
 * and one capped night cannot cross the 10% regrade step (RC-8).
 */
const prompt = loadPrompt('environmental-prompts/62-root-crop-frost-cellar-loss-farmer.md');

/** Call one read-only tool through the API and return its details. */
async function call(
  page: Page,
  name: string,
  args: Record<string, unknown> = {},
): Promise<Record<string, unknown>> {
  const request = page.request;
  const { sessionId } = await createSession(request);
  try {
    const result = await submitTurn(request, sessionId, [{ name, args }]);
    expect(result.ok, `${name} answers: ${result.code}`).toBe(true);
    return (result.results[0]?.details ?? {}) as Record<string, unknown>;
  } finally {
    await stopSession(request, sessionId);
  }
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test("The cellar card shows each lot's temperature, protection condition, quantity and grade before a cold night.", async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Storage');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Storage status')).toBeVisible();
    // Engine authority (stage 1): root lot rows publish storability, curing,
    // holding temperature/RH, ventilation and the holding window.
    const storage = await call(page, 'get_storage_status');
    expect(
      Array.isArray(storage['rootLots']),
      'root lots are published as their own rows',
    ).toBe(true);
    test.fail(
      true,
      'gap: there is no root-cellar card with a per-lot frost badge or threshold - clampCondition is not even in the passport input type and appears only as a hint row (lot-quality.ts:380-412; storage-desk.tsx:263); no exposure threshold or projected loss is published (RC-6)',
    );
    await expect(office.getByText(/clamp/i).first()).toBeVisible();
    await expect(office.getByText(/°C/).first()).toBeVisible();
    await expect(office.getByText(/grade/i).first()).toBeVisible();
    await expect(office.getByText(/threshold/i).first()).toBeVisible();
  });

  test('The frost night is shown with a forecast band and an estimated loss per lot.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Storage');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Storage status')).toBeVisible();
    // The forecast really carries a tMinC band for seven days (stage 1).
    const forecast = await call(page, 'get_weather_forecast', { days: 7 });
    const days = (forecast['forecasts'] ?? []) as readonly Record<
      string,
      unknown
    >[];
    expect(days.length, 'a seven-day forecast is published').toBe(7);
    for (const day of days) {
      const confidence = (day['confidence'] ?? {}) as Record<string, unknown>;
      expect(confidence['tMinC'], 'each day carries a tMinC interval').toBeDefined();
    }
    test.fail(
      true,
      'gap: no frost-night alert shows a temperature band or an estimated loss percentage per lot - rootFrostExposureLossPct is never projected (crop-quality.ts:469-477); exposure settles only during the randomly rolled frost event (annual probability 0.18), not on a sub-zero night (RC-1)',
    );
    await expect(
      office.getByText(/Tonight .*°C .*\(-?\d+ to -?\d+\)/),
    ).toBeVisible();
    await expect(office.getByText(/estimated loss/i)).toBeVisible();
  });

  test('Protection changes the persisted condition and measurably reduces the settled loss.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Storage');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Storage status')).toBeVisible();
    test.fail(
      true,
      'gap: there is no protection action wired on the lot, so neither the persisted clamp condition nor a reduced settled loss can be observed (storage-desk.tsx:611-625; storage.ts:273-362); protection is a label that skips the frost write regardless of the recorded cellar temperature, and the readings are free caller claims (RC-4, RC-5)',
    );
    await expect(office.getByText(/protection condition/i)).toBeVisible();
    await expect(office.getByText(/settled loss/i)).toBeVisible();
  });

  test('The night applies the loss once and regrades the lot, with the cause in the lot history - never a notice alone.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Storage');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Storage status')).toBeVisible();
    test.fail(
      true,
      'gap: there is no grade history with cause and no applied-once loss line - the lot carries only its current grade and the notice has no before/after or lot link (crop-quality.ts:480-534); the writer is real, but one capped 5% night cannot reach the 10% grade step (RC-8) and the lot write has no once-key (RC-7)',
    );
    await expect(office.getByText(/regraded/i)).toBeVisible();
    await expect(office.getByText(/applied once/i)).toBeVisible();
  });

  test('The regraded lot prices at the lower grade on the sale ticket, and any protected-versus-exposed comparison is honest about whether the engine ran it.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Storage');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Storage status')).toBeVisible();
    test.fail(
      true,
      'gap: no sale ticket attributes a frost regrade, and no protected-versus-exposed comparison states whether the engine ran it (market-depth.tsx:107-213); the only paired lenses are standing-crop proxies, so no root-storage counterfactual exists (stage 5)',
    );
    await expect(office.getByText(/lower grade/i)).toBeVisible();
    await expect(office.getByText(/counterfactual/i)).toBeVisible();
  });

  test('The protection dialog uses a lot picker and a cover-type select; the heat target is bounded in °C, unit-labelled and defaulted to the frost-safe setting.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Storage');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Storage status')).toBeVisible();
    test.fail(
      true,
      'gap: there is no protection dialog with a lot picker, cover-type select or a bounded heat target in °C - the paid cover cost is fixed at 1,200 cents and only appears after the call (storage.ts:275)',
    );
    await expect(office.getByLabel(/cover type/i)).toBeVisible();
    await expect(office.getByLabel(/heat target/i)).toBeVisible();
    await expect(office.getByText(/°C/).first()).toBeVisible();
  });

  test("The night's loss estimate is visibly distinct from the morning's settled tonnes and grade, and a missing temperature read shows as unavailable, not zero.", async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Storage');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Storage status')).toBeVisible();
    test.fail(
      true,
      'gap: no estimate-versus-settled distinction exists, and an unread lot temperature is simply omitted, which reads as safe rather than unknown (lot-quality.ts:449-459)',
    );
    await expect(office.getByText(/temperature not read/i)).toBeVisible();
    await expect(office.getByText(/unavailable/i).first()).toBeVisible();
  });

  test('The protection receipt stays in the dialog after confirm, and the deal - loss avoided versus cost - is visible before Confirm.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Storage');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Storage status')).toBeVisible();
    test.fail(
      true,
      'gap: no protection receipt exists, and the loss-avoided-versus-cost deal is never shown before Confirm',
    );
    await expect(office.getByText(/loss avoided/i)).toBeVisible();
    await expect(office.getByText(/Protect another lot/i)).toBeVisible();
  });

  test('The lot rows at 360 px do not overflow horizontally, the Protect button is 44 px, and axe is clean with the dialog open.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Storage');
    await axeClean(page, { dialog: true });
    await noOverflow360(page, { dialog: true });
    const office = page.getByRole('dialog', { name: 'Farm office' });
    test.fail(
      true,
      'gap: no root-lot rows or Protect button exist, so their 360 px layout and axe result cannot be verified',
    );
    await expect(
      office.getByRole('button', { name: /protect lot|cover lot/i }),
    ).toBeVisible();
  });

  test('A test names the behaviour: covering a clamp before a cold night changes the persisted condition and the settled loss is lower than the unprotected estimate.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Storage');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Storage status')).toBeVisible();
    test.fail(
      true,
      'gap: clamp covering does not exist on the lot, so the persisted condition change and the lower settled loss cannot be demonstrated; a protected label does skip the frost write in the engine (stage 4), but the label is free by default and unlinked to temperature',
    );
    await expect(office.getByText(/settled loss/i)).toBeVisible();
    await expect(office.getByText(/unprotected estimate/i)).toBeVisible();
  });
});
