// Tiny read-only Supabase (PostgREST) client for the public website.
// The full @supabase/supabase-js library (~150 KB) is only loaded in the admin panel;
// visitors get this ~2 KB version instead, with responses cached for instant repeat views.

export const SUPABASE_URL = 'https://cbewypnoboyaknagckpq.supabase.co';
export const SUPABASE_KEY = 'sb_publishable_KbKBwROxnhqUpauBF_CYVQ_NlJG5dov';

const memory = new Map(); // url -> Promise<{ data, error }>
const LS_PREFIX = 'db:';

const readStored = (url) => {
  try {
    const raw = localStorage.getItem(LS_PREFIX + url);
    return raw ? JSON.parse(raw) : undefined;
  } catch {
    return undefined;
  }
};

const writeStored = (url, data) => {
  try {
    localStorage.setItem(LS_PREFIX + url, JSON.stringify(data));
  } catch {
    /* storage full or blocked: ignore */
  }
};

const request = (url, { single, maybe }) => {
  if (memory.has(url)) return memory.get(url);
  // Requests already started by the inline script in index.html (see there)
  const early = typeof window !== 'undefined' && window.__prefetch && window.__prefetch[url];
  if (early) delete window.__prefetch[url];
  const p = (early || fetch(url, {
    headers: {
      apikey: SUPABASE_KEY,
      Authorization: `Bearer ${SUPABASE_KEY}`,
      Accept: single || maybe ? 'application/vnd.pgrst.object+json' : 'application/json',
    },
  }))
    .then(async (res) => {
      if (res.status === 406 && maybe) return { data: null, error: null };
      const body = await res.json().catch(() => null);
      if (!res.ok) {
        memory.delete(url);
        return { data: null, error: body || { message: res.statusText } };
      }
      writeStored(url, body);
      return { data: body, error: null };
    })
    .catch((error) => {
      memory.delete(url);
      return { data: null, error };
    });
  memory.set(url, p);
  return p;
};

class Query {
  constructor(table) {
    this.table = table;
    this.params = [];
    this.orders = [];
    this.opts = {};
  }
  select(cols = '*') { this.params.push(['select', cols]); return this; }
  eq(col, val) { this.params.push([col, `eq.${val}`]); return this; }
  ilike(col, pattern) { this.params.push([col, `ilike.${pattern}`]); return this; }
  or(expr) { this.params.push(['or', `(${expr})`]); return this; }
  order(col, { ascending = true } = {}) { this.orders.push(`${col}.${ascending ? 'asc' : 'desc'}`); return this; }
  limit(n) { this.params.push(['limit', String(n)]); return this; }
  single() { this.opts.single = true; return this; }
  maybeSingle() { this.opts.maybe = true; return this; }

  url() {
    const qs = new URLSearchParams(this.params);
    if (this.orders.length) qs.set('order', this.orders.join(','));
    return `${SUPABASE_URL}/rest/v1/${this.table}?${qs}`;
  }

  // Last saved copy of this exact query (from an earlier visit), for instant first paint
  cached() {
    return readStored(this.url());
  }

  then(resolve, reject) {
    return request(this.url(), this.opts).then(resolve, reject);
  }
}

export const db = { from: (table) => new Query(table) };
