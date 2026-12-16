import type { Page } from '@playwright/test';
import {
  expect,
  sharedChecks,
  startFarm,
  test,
} from '../../../support/fixtures.ts';
import {
  advanceSession,
  createSession,
  openOffice,
  sessionDetail,
  stopSession,
  submitTurn,
} from '../../../support/flows.ts';
import { loadPrompt } from '../../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../../support/probes.ts';

/**
 * Stale-observation farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Field Imagery card on the field drawer,
 * the freshness badge, the valid-until line, the prescription button, the
 * sensor confidence meter, and the imagery alert in the inbox. A field-map
 * overlay that dims fields whose latest reading is stale.
 *
 * Analysis (Needs core work): the engine already dates every imagery reading,
 * computes freshness on the correct boundary and raises alerts that name the
 * refresh tool, but the dashboard has no imagery surface at all; only sensor
 * expiry rows on the field desk approximate the experience.
 *
 * Results (prompt_results/agent-extra-readiness/observability/stale-observation-farmer):
 * FUNCTIONAL - freshness is live and correctly timed, with one Medium dead end;
 * findings 0 high, 1 medium, 3 low, 1 info - the 365-day information algebra is
 * shared, expiry is derived from the order date plus the revisit band and the
 * alert fires before, at and after expiry, every alert carries
 * `enablingTool: order_imagery`, but imagery orders are capped at 12 with no
 * eviction (SO-01), stale/expiring severity is inverted (SO-02), a legacy
 * order without a stored expiry year can expire early across a year boundary
 * (SO-03), the prescription has no applied marker so a repeat charges again
 * (SO-04) and the alert message text omits the tool name (SO-05).
 */
const prompt = loadPrompt('extra-prompts/observability/09-stale-observation-farmer.md');

/** The Farm office on its Fields desk, with field F-001 selected. */
async function fieldDrawer(page: Page) {
  await openOffice(page, 'Fields');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await expect(office).toBeVisible();
  await office
    .getByRole('button', { name: /^F-001/ })
    .first()
    .click();
  return office;
}

/** The Farm office on its Info desk (the Advice inbox is the default tab). */
async function infoDesk(page: Page) {
  await openOffice(page, 'Info');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await expect(office.getByText('Advice inbox').first()).toBeVisible();
  return office;
}

/** The first field id the served context publishes for a session. */
async function firstFieldId(
  page: Page,
  sessionId: string,
): Promise<string> {
  const detail = await sessionDetail(page.request, sessionId);
  const fields =
    (detail.context as unknown as {
      fields?: readonly Record<string, unknown>[];
    })?.fields ?? [];
  const id = fields.map((field) => field['id']).find(
    (value): value is string => typeof value === 'string',
  );
  expect(id, 'the served context publishes a field').toBeDefined();
  return id as string;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Every reading shows its ordered day and valid-until day.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await fieldDrawer(page);
    // The closest dated reading today is the sensor row: last read, noise and
    // expiry, with an honest empty state when no sensor is installed.
    await expect(office.getByText('Sensors').first()).toBeVisible();
    await expect(
      office.getByText(
        /No sensor on this field|last read|expired - replace it|d left/,
      ),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no imagery reading with a taken day and a valid-until day exists anywhere - a reading shows its age and expiry at best, and its made day lives only inside a collapsed "Published detail" block',
    );
    await expect(office.getByText(/taken day \d+/i).first()).toBeVisible();
    await expect(
      office.getByText(/valid until day \d+/i).first(),
    ).toBeVisible();
  });

  test('A reading is flagged stale only after its valid-until day, never before or only on that day.', async ({
    page,
  }) => {
    // Results (stages 2-4): the engine boundary is inclusive - a reading is
    // fresh through its valid-until day (`infoNotExpired` uses <=) and the
    // status counts it as expiring, not stale, until the day after.
    const { sessionId } = await createSession(page.request, {
      seed: 'ux-imagery-stale',
    });
    try {
      const fieldId = await firstFieldId(page, sessionId);
      const order = await submitTurn(page.request, sessionId, [
        {
          name: 'order_imagery',
          args: { fieldId, productId: 'satellite_ndvi' },
        },
      ]);
      expect(order.ok, 'the imagery order is accepted').toBe(true);
      expect(
        order.results[0]?.details?.['costCents'],
        'the order publishes its cost',
      ).toBe(90_000);
      expect(
        String(order.results[0]?.details?.['orderId'] ?? ''),
        'the order is an IMG record',
      ).toMatch(/^IMG-/);
      const status = async (): Promise<Record<string, unknown>> => {
        const read = await submitTurn(page.request, sessionId, [
          { name: 'get_imagery_status', args: {} },
        ]);
        expect(read.ok, 'the imagery status reads').toBe(true);
        return read.results[0]?.details ?? {};
      };
      const atOrder = await status();
      expect(
        atOrder['stale'],
        'a 14-day reading is not stale on its order day',
      ).toBe(0);
      expect(atOrder['expiringSoon']).toBe(0);
      expect(
        atOrder['enablingTool'],
        'the status names the refresh tool',
      ).toBe('order_imagery');
      for (let day = 0; day < 14; day += 1) {
        await advanceSession(page.request, sessionId, 'day');
      }
      const onExpiry = await status();
      expect(
        onExpiry['stale'],
        'the valid-until day is still fresh: stale starts only after it',
      ).toBe(0);
      expect(
        onExpiry['expiringSoon'],
        'the valid-until day is counted as expiring',
      ).toBe(1);
      await advanceSession(page.request, sessionId, 'day');
      const afterExpiry = await status();
      expect(
        afterExpiry['stale'],
        'the day after valid-until is stale',
      ).toBe(1);
    } finally {
      await stopSession(page.request, sessionId);
    }
    await startFarm(page);
    const office = await infoDesk(page);
    test.fail(
      true,
      'gap: no valid-until day is published for any reading, so the boundary cannot be observed in the UI; staleness is a boolean badge on sensors and wildlife only, and results SO-02 says the alert severity is inverted - an expired reading is low while an expiring-but-fresh reading is medium',
    );
    await expect(office.getByText(/valid until day/i).first()).toBeVisible();
    await expect(
      office.getByText(/expiring today/i).first(),
    ).toBeVisible();
  });

  test('A stale or unusable reading names the refresh or prescription tool.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await infoDesk(page);
    test.fail(
      true,
      'gap: an expiring advice read is only badged with its age; no refresh or prescription action is offered anywhere in the desk, and the imagery tools (order_imagery, apply_imagery_prescription) are reachable only through the generic tool index (results SO-05: the alert message text omits the tool name that the structured enablingTool field carries)',
    );
    await expect(
      office.getByRole('button', {
        name: /^Refresh imagery|^Apply prescription/,
      }),
    ).toBeVisible();
  });

  test("Sensor noise reaches the reading's confidence for an installed sensor.", async ({
    page,
  }) => {
    await startFarm(page);
    const office = await fieldDrawer(page);
    await expect(office.getByText('Sensors').first()).toBeVisible();
    test.fail(
      true,
      "gap: no imagery reading exists, and no surface states the installed sensor's noise level or how it lowers a reading's confidence",
    );
    await expect(office.getByText(/noise level/i).first()).toBeVisible();
  });

  test('A field with no reading shows an order action instead of an empty chart.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office).toBeVisible();
    test.fail(
      true,
      'gap: there is no imagery card or order action on the field drawer, so a field with no reading has no honest empty state',
    );
    await expect(
      office.getByRole('button', { name: /Order scan/ }),
    ).toBeVisible();
  });

  test('Applying a prescription from a low-confidence reading warns first.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await infoDesk(page);
    test.fail(
      true,
      'gap: there is no prescription action and no low-confidence warning before applying one (results SO-04: the prescription has no applied marker, so applying the same order twice charges 45,000 cents twice)',
    );
    await expect(office.getByText(/low confidence/i).first()).toBeVisible();
    await expect(
      office.getByRole('button', { name: /Apply prescription/ }),
    ).toBeVisible();
  });

  test('Field and sensor are pickers from the served context; the revisit band is bounded, defaulted, and previews its cost and valid-until day.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByRole('button', { name: /^F-001/ }).first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no imagery order form: no sensor picker (installed sensors only) and no revisit band with its cost and implied valid-until day',
    );
    await expect(
      office.getByRole('combobox', { name: /sensor/i }),
    ).toBeVisible();
    await expect(office.getByText(/valid to day \d+/i)).toBeVisible();
  });

  test('After ordering, a receipt shows the new taken and valid-until days, the sensor, the confidence and the cost.', async ({
    page,
  }) => {
    // Results (stage 7): ordering a scan is a real debit - the tool publishes
    // the order id and cost, and the cash moves by exactly that cost once.
    const { sessionId } = await createSession(page.request, {
      seed: 'ux-imagery-receipt',
    });
    try {
      const before = await sessionDetail(page.request, sessionId);
      const cashBefore = before.context?.finance?.cashCents ?? 0;
      const fieldId = await firstFieldId(page, sessionId);
      const order = await submitTurn(page.request, sessionId, [
        {
          name: 'order_imagery',
          args: { fieldId, productId: 'drone_thermal' },
        },
      ]);
      expect(order.ok, 'the scan order is accepted').toBe(true);
      expect(
        order.results[0]?.details?.['costCents'],
        'the order publishes its cost',
      ).toBe(180_000);
      const after = await sessionDetail(page.request, sessionId);
      expect(
        cashBefore - (after.context?.finance?.cashCents ?? 0),
        'the scan is charged once at its published cost',
      ).toBe(180_000);
    } finally {
      await stopSession(page.request, sessionId);
    }
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByRole('heading', { name: 'Grid telemetry' })).toBeVisible();
    test.fail(
      true,
      'gap: there is no scan order action, so no receipt with taken/valid-until days, sensor, confidence and cost can be produced (results SO-01: retained orders are capped at 12 with no eviction, so after 12 lifetime purchases order_imagery fails forever)',
    );
    await expect(office.getByText(/taken day \d+/i).first()).toBeVisible();
  });

  test('A missing sensor reads "sensor not installed", not "low confidence", and links to the sensor shop.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await fieldDrawer(page);
    // The drawer is honest today: it says there is no sensor, not that the
    // confidence is low, and does not invent a reading.
    await expect(office.getByText(/No sensor on this field/)).toBeVisible();
    await expect(office.getByText(/low confidence/i)).toHaveCount(0);
    test.fail(
      true,
      'gap: the exact "sensor not installed" wording and a link to the sensor shop are missing - the drawer only says no sensor is present and the buy action is absent from the Guided catalog',
    );
    await expect(office.getByText('sensor not installed')).toBeVisible();
    await expect(
      office.getByRole('link', { name: /sensor shop/i }),
    ).toBeVisible();
  });

  test('At 360 px the imagery card has no horizontal overflow and its actions keep 44 px targets.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await infoDesk(page);
    await noOverflow360(page, { dialog: true });
    test.fail(
      true,
      'gap: there is no imagery card, and the office buttons are 24-32 px tall, below the 44 px target',
    );
    const short = await office.locator('button:visible').evaluateAll((all) =>
      all
        .map((button) => Math.round(button.getBoundingClientRect().height))
        .filter((height) => height > 0 && height < 44),
    );
    expect(short, 'every visible control is at least 44 px').toEqual([]);
  });

  test('Axe reports no serious or critical violations; freshness and confidence are readable as text, not color alone.', async ({
    page,
  }) => {
    await startFarm(page);
    await infoDesk(page);
    test.fail(
      true,
      'gap: there is no imagery freshness badge with a day count; staleness elsewhere is a single word badge with no valid-until in its accessible name, and no confidence meter exists',
    );
    await expect(
      page.getByText(/Stale - \d+ days? past valid-until/),
    ).toBeVisible();
    await axeClean(page, { dialog: true });
  });
});
