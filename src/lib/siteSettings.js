import { db } from './db';

// Simple on/off switches stored in the `settings` table (key/value rows).
// All switches are fetched in ONE request and shared by every component.
const allQuery = () => db.from('settings').select('key,value');

const toMap = (rows) => Object.fromEntries((rows || []).map((r) => [r.key, r.value]));

let all = null;
const loadAll = () => {
  if (!all) all = allQuery().then(({ data, error }) => { if (error) { all = null; return {}; } return toMap(data); });
  return all;
};

// Last known value from an earlier visit (no network), so menus don't flicker
export const getSettingCached = (key, fallback = false) => {
  const map = toMap(allQuery().cached());
  return key in map ? map[key] : fallback;
};

export const getSetting = async (key, fallback = false) => {
  const map = await loadAll();
  return key in map ? map[key] : fallback;
};

// Admin only: writes need the signed-in Supabase session, so the full client is loaded here
export const setSetting = async (key, value) => {
  const { supabase } = await import('../supabaseClient');
  const { data, error } = await supabase.from('settings').update({ value }).eq('key', key).select();
  if (error) throw error;
  if (!data || data.length === 0) {
    const { error: insertError } = await supabase.from('settings').insert({ key, value });
    if (insertError) throw insertError;
  }
  if (all) all = all.then((map) => ({ ...map, [key]: value }));
};
