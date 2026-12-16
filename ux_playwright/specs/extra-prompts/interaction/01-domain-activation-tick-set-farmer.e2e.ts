import { expect, sharedChecks, startFarm, test } from '../../../support/fixtures.ts';
import {
  advanceSession,
  createSession,
  openAction,
  openOffice,
  stopSession,
  turnContext,
} from '../../../support/flows.ts';
import { loadPrompt } from '../../../support/prompts.ts';
import { noOverflow360 } from '../../../support/probes.ts';

/**
 * Growing the farm without changing the shape of the season - gameplay UX
 * prompt
 *
 * Where it appears (Guided Farm): the Farm board's Enterprises strip with
 * domain chips; the Enterprise card for each available domain; the Season card
 * (day, phase, rounds); the journal line for each activation; the plan chip
 * when a plan needs re-baselining.
 *
 * Analysis (Partially supported): Partially supported - active domains really
 * are derived from farm state and the Integrity desk already renders a
 * per-enterprise coverage table, but the Guided Farm has no Enterprises strip
 * or enterprise card, no "shape of the day stays the same" promise, no
 * activation receipt, and no plan re-baseline.
 *
 * Results (prompt_results/agent-extra-readiness/interaction/domain-activation-tick-set-farmer):
 * PASS on the core invariance with findings; the tick set is options-derived
 * and asserted on the live tick, but the observation's systems field is
 * domain-derived (F1) and assertDomainCapabilities is a tautology (F2);
 * findings 2 high (F1, F2), 2 medium (F3 apiary discoverability, F4 only
 * livestock gates tools), 2 low (F5 dead alias, F6 capability vocabulary).
 */
const prompt = loadPrompt('extra-prompts/interaction/01-domain-activation-tick-set-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Activating any enterprise changes the Enterprises strip and desk cards but never the day count, phase set or rounds shown on the Season card.', async ({
    page,
  }) => {
    await startFarm(page);
    await expect(page.getByText(/Day \d+ · Year \d+/)).toBeVisible();
    // Results (stages 1-2): the opening active set is derived from state
    // presence - farm, livestock, machinery, storage - and apiary stays out
    // until a colony exists (active-domains.ts:11-35).
    const { sessionId } = await createSession(page.request);
    try {
      const context = await turnContext(page.request, sessionId);
      const domains = (
        context as unknown as { domains?: readonly string[] }
      ).domains;
      expect(domains, 'the active domain set is published').toEqual(
        expect.arrayContaining(['farm', 'livestock', 'machinery', 'storage']),
      );
      expect(domains, 'no apiary domain without a colony').not.toContain(
        'apiary',
      );
    } finally {
      await stopSession(page.request, sessionId);
    }
    await page.getByText('Run details', { exact: true }).click();
    const phaseStrip = page.locator('[aria-label="Day phases"]');
    await expect(phaseStrip).toBeVisible();
    for (const phase of ['morning', 'afternoon', 'evening', 'night']) {
      await expect(phaseStrip.getByText(phase, { exact: true })).toBeVisible();
    }
    await expect(
      page.getByRole('img', { name: /\d+ of \d+ actions left this phase/ }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the Farm board has no Enterprises strip or domain chips, so there is nothing an activation could change',
    );
    await expect(page.getByRole('tablist', { name: 'Enterprises' })).toBeVisible();
  });

  test('The activation preview states cost, new domain, new chores and what stays the same before confirm.', async ({
    page,
  }) => {
    await startFarm(page);
    await expect(page.getByText(/Day \d+ · Year \d+/)).toBeVisible();
    const action = await openAction(page, 'buy-livestock');
    await expect(action.getByRole('button', { name: 'Review' })).toBeVisible();
    test.fail(
      true,
      'gap: no activation preview exists; the action preview shows cost lines but never the new domain, new chores or a "what stays the same" statement',
    );
    await expect(action.getByText(/season unchanged/)).toBeVisible();
  });

  test('A domain with a missing capability seam shows a plain-language Needs attention state, never a working-looking dead card.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Integrity');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Enterprise coverage' }),
    ).toBeVisible();
    await expect(
      office.getByText(/Coverage comes from the engine, never from the act of activating an enterprise/),
    ).toBeVisible();
    // Results (stage 3, F2): assertDomainCapabilities cannot throw because
    // `present` is the same predicate that produced `enabled`.
    test.fail(
      true,
      'gap: a domain with missing supporting state is labelled "missing" in the coverage table, not "Needs attention", and no enabling action is offered',
    );
    await expect(office.getByText(/Needs attention/)).toBeVisible();
  });

  test('A recorded farm plan is not silently invalidated by a pivot; the UI offers an explicit update and keeps the old plan visible.', async ({
    page,
  }) => {
    await startFarm(page);
    await expect(page.getByRole('tab', { name: /^Plan/ })).toBeVisible();
    test.fail(
      true,
      'gap: the plan tray has no pivot detection, no explicit update offer and no old-plan history',
    );
    await expect(page.getByText(/Recorded before your pivot/)).toBeVisible();
  });

  test('Two seasons with different enterprise mixes under the same ruleset show the same season length and phase structure.', async ({
    page,
  }) => {
    const first = await createSession(page.request, { seed: 'ux-domain-a' });
    const second = await createSession(page.request, { seed: 'ux-domain-b' });
    try {
      const shape = async (sessionId: string) => {
        const context = await turnContext(page.request, sessionId);
        const session = context.session as {
          readonly horizonDays?: number;
          readonly phase?: string;
        };
        return { horizonDays: session.horizonDays, phase: session.phase };
      };
      const seasonA = await shape(first.sessionId);
      const seasonB = await shape(second.sessionId);
      expect(seasonA.horizonDays, 'the season length is published').toBeDefined();
      expect(seasonB, 'two seasons share the same length and opening phase').toEqual(
        seasonA,
      );
      // Results (stage 5): the system set is a pure function of options, so
      // two enterprise mixes walk one identical phase structure.
      await advanceSession(page.request, first.sessionId, 'phase');
      await advanceSession(page.request, second.sessionId, 'phase');
      const nextA = await shape(first.sessionId);
      const nextB = await shape(second.sessionId);
      expect(nextB.phase, 'both seasons walk the same phase order').toBe(
        nextA.phase,
      );
    } finally {
      await stopSession(page.request, first.sessionId);
      await stopSession(page.request, second.sessionId);
    }
  });

  test("The enterprise chip's state word (Active, Available, Needs setup) is text, not colour, and the locked hint is one sentence.", async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Integrity');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Enterprise coverage' }),
    ).toBeVisible();
    // The coverage table already spells each state as a word.
    await expect(office.getByRole('columnheader', { name: 'State' })).toBeVisible();
    await expect(office.getByText(/present|missing|not active/).first()).toBeVisible();
    // Results (stage 2, F6): activeDomains publishes farm and bees but the
    // capability map has no row for either, and lists a non-domain
    // extendedSystems row.
    test.fail(
      true,
      'gap: there are no enterprise chips and no locked hint; the coverage table uses an active yes/no plus a state word instead',
    );
    await expect(office.getByText(/Needs setup/)).toBeVisible();
  });

  test('Add is disabled with a visible reason when a pen or hive site is missing, and enabled once the picker holds a valid value.', async ({
    page,
  }) => {
    await startFarm(page);
    await expect(page.getByText(/Day \d+ · Year \d+/)).toBeVisible();
    test.fail(
      true,
      'gap: there is no Enterprise card with an Add button, so neither its disabled reason nor its enabled state exists',
    );
    await expect(
      page.getByRole('button', { name: /^Add .*enterprise/ }),
    ).toBeVisible();
  });

  test('The activation receipt names the money posted, the tools unlocked, the cards added and "No phase or day was inserted".', async ({
    page,
  }) => {
    await startFarm(page);
    await expect(page.getByText(/Day \d+ · Year \d+/)).toBeVisible();
    test.fail(
      true,
      'gap: no activation receipt exists; an action receipt lists money lines but never the unlocked tools, the added cards or a season statement',
    );
    await expect(page.getByText(/No phase or day was inserted/)).toBeVisible();
  });

  test('A 360 px render of the Enterprises strip and the enterprise card has no horizontal overflow.', async ({
    page,
  }) => {
    await startFarm(page);
    await expect(page.getByText(/Day \d+ · Year \d+/)).toBeVisible();
    test.fail(
      true,
      'gap: neither the Enterprises strip nor the enterprise card exists to render at 360 px',
    );
    await noOverflow360(page);
    await expect(page.getByRole('tablist', { name: 'Enterprises' })).toBeVisible();
  });

  test('A test would fail if activation changed the day count, phase set or rounds on the Season card.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Integrity');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByRole('button', { name: /^Try it/ })).toBeVisible();
    await office.getByRole('button', { name: /^Try it/ }).click();
    const drawer = page.getByRole('dialog', {
      name: 'Try it - integrity probes',
    });
    await expect(drawer.getByText('Probe families', { exact: true })).toBeVisible();
    await expect(drawer.getByText('Phase lock', { exact: true }).first()).toBeVisible();
    test.fail(
      true,
      'gap: no labelled probe activates an enterprise and compares the Season card; the probe families are Dry run, Replay, Alias, Phase lock, Batch and Gate',
    );
    await expect(drawer.getByText(/activation changed the day count/)).toBeVisible();
  });
});
