import { supabase } from '../supabaseClient';

// Simple on/off switches stored in the `settings` table (key/value rows).
export const getSetting = async (key, fallback = false) => {
  const { data, error } = await supabase.from('settings').select('value').eq('key', key).maybeSingle();
  if (error || !data) return fallback;
  return data.value;
};

export const setSetting = async (key, value) => {
  const { data, error } = await supabase.from('settings').update({ value }).eq('key', key).select();
  if (error) throw error;
  if (!data || data.length === 0) {
    const { error: insertError } = await supabase.from('settings').insert({ key, value });
    if (insertError) throw insertError;
  }
};
