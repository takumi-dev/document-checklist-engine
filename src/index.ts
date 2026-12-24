/** Each string is one document ID. Each requirement consumes one choice by default. */
export interface Requirement {
  id: string;
  accept: readonly string[];
  when?: Readonly<Record<string, boolean>>;
  maxAgeDays?: number;
}
export type Evidence = string | { id: string; issuedOn?: string; expiresOn?: string };
export interface Checklist {
  requirements: readonly Requirement[];
  submitted?: readonly Evidence[];
  facts?: Readonly<Record<string, boolean>>;
  asOf?: string;
  reuse?: boolean;
  maxSteps?: number;
}
export interface Choice {
  requirement: string;
  document: string;
  action: 'keep' | 'supply' | 'renew';
}
export interface Plan {
  missing: string[];
  assignments: Choice[];
}
export class ChecklistLimitError extends RangeError {}

function key(value: string) {
  if (typeof value !== 'string' || !value.trim()) throw new TypeError('Use non-empty string IDs');
  return value;
}
function day(value: string | undefined) {
  if (typeof value !== 'string' || !/^\d{4}-\d\d-\d\d$/.test(value))
    throw new TypeError('Expected YYYY-MM-DD including asOf for dated checks');
  const t = Date.parse(value + 'T00:00:00Z');
  if (!Number.isFinite(t) || new Date(t).toISOString().slice(0, 10) !== value)
    throw new RangeError('Invalid calendar date');
  return t / 86400000;
}

/** Enumerate irreducible additions. The first plan minimizes new documents globally. */
export function evaluateDocuments(input: Checklist) {
  const { requirements, submitted = [], facts = {}, asOf, reuse = false, maxSteps = 50000 } = input;
  if (!Number.isSafeInteger(maxSteps) || maxSteps < 1 || typeof reuse !== 'boolean')
    throw new TypeError('Invalid reuse or maxSteps');
  if (!Array.isArray(requirements) || requirements.length > 100)
    throw new RangeError('Expected at most 100 requirements');
  const today = asOf === undefined ? undefined : day(asOf);
  const items = new Map<string, { start?: number | undefined; end?: number | undefined }>();
  for (const raw of submitted) {
    const { id, issuedOn, expiresOn } = typeof raw === 'string' ? { id: raw } : raw;
    if (items.has(key(id))) throw new TypeError('Duplicate document ID: ' + id);
    const start = issuedOn === undefined ? undefined : day(issuedOn);
    const end = expiresOn === undefined ? undefined : day(expiresOn);
    if (start !== undefined && end !== undefined && start > end)
      throw new RangeError('Issue date after expiry');
    if ((start !== undefined || end !== undefined) && today === undefined)
      throw new TypeError('Provide asOf');
    items.set(id, { start, end });
  }
  const seen = new Set<string>();
  const skipped: string[] = [];
  const active = requirements.filter((r: Requirement) => {
    if (seen.has(key(r.id))) throw new TypeError('Duplicate requirement: ' + r.id);
    seen.add(r.id);
    if (
      !Array.isArray(r.accept) ||
      !r.accept.length ||
      new Set(r.accept.map(key)).size !== r.accept.length
    )
      throw new TypeError('Supply distinct choices for ' + r.id);
    if (
      r.maxAgeDays !== undefined &&
      (!Number.isSafeInteger(r.maxAgeDays) || r.maxAgeDays < 0 || today === undefined)
    )
      throw new TypeError('Specify nonnegative maxAgeDays and asOf');
    if (r.when !== undefined && (!r.when || typeof r.when !== 'object' || Array.isArray(r.when)))
      throw new TypeError('Expected a condition object');
    let enabled = true;
    for (const [name, want] of Object.entries(r.when ?? {})) {
      if (
        typeof want !== 'boolean' ||
        !Object.prototype.hasOwnProperty.call(facts, name) ||
        typeof facts[name] !== 'boolean'
      )
        throw new TypeError('Expected boolean fact: ' + name);
      if (facts[name] !== want) enabled = false;
    }
    if (!enabled) skipped.push(r.id);
    return enabled;
  });
  const used = new Set<string>(),
    needed = new Set<string>(),
    path: Choice[] = [];
  const plans: Plan[] = [];
  let steps = 0;
  const tick = () => {
    if (++steps > maxSteps)
      throw new ChecklistLimitError(
        'Checklist too large. Split independent sections or increase maxSteps.',
      );
  };
  function search(i: number): void {
    tick();
    // Any completed subset already covers every possible extension of this branch.
    for (const p of plans) {
      tick();
      if (p.missing.every((id) => needed.has(id))) return;
    }
    if (i === active.length) {
      for (let j = plans.length - 1; j >= 0; j--) {
        const prior = plans[j]!;
        if ([...needed].every((id) => prior.missing.includes(id))) plans.splice(j, 1);
      }
      plans.push({ missing: [...needed].sort(), assignments: [...path] });
      return;
    }
    const r: Requirement = active[i]!;
    for (const id of r.accept) {
      tick();
      const taken = used.has(id);
      if (taken && !reuse) continue;
      const item = items.get(id);
      const valid =
        item &&
        (item.start === undefined || item.start <= today!) &&
        (item.end === undefined || item.end >= today!) &&
        (r.maxAgeDays === undefined ||
          (item.start !== undefined && today! - item.start <= r.maxAgeDays));
      const already = needed.has(id);
      if (!valid) needed.add(id);
      used.add(id);
      path.push({
        requirement: r.id,
        document: id,
        action: valid ? 'keep' : item ? 'renew' : 'supply',
      });
      search(i + 1);
      path.pop();
      if (!taken) used.delete(id);
      if (!already) needed.delete(id);
    }
  }
  search(0);
  plans.sort((a, b) => a.missing.length - b.missing.length);
  const best = plans[0];
  return {
    status: !best ? 'conflict' : best.missing.length ? 'missing' : 'complete',
    complete: best?.missing.length === 0,
    minimumAdditionalDocuments: best?.missing.length ?? null,
    missing: best?.missing ?? [],
    alternatives: plans,
    skipped,
  } as const;
}
