import { createClient } from '@supabase/supabase-js'

const supabaseUrl = 'https://cbewypnoboyaknagckpq.supabase.co'
const supabaseAnonKey = 'sb_publishable_KbKBwROxnhqUpauBF_CYVQ_NlJG5dov'

export const supabase = createClient(supabaseUrl, supabaseAnonKey)

// Every image/video uploaded from the admin panel is compressed automatically
// before it is sent to Supabase Storage (see src/lib/compressMedia.js).
const originalFrom = supabase.storage.from.bind(supabase.storage)
supabase.storage.from = (bucket) => {
  const api = originalFrom(bucket)
  const originalUpload = api.upload.bind(api)
  api.upload = async (path, file, options = {}) => {
    if (file instanceof Blob && /^(image|video)\//.test(file.type)) {
      const { compressForUpload } = await import('./lib/compressMedia')
      const compressed = await compressForUpload(file)
      if (compressed !== file) {
        file = compressed
        options = { ...options, contentType: compressed.type }
      }
    }
    return originalUpload(path, file, { cacheControl: '31536000', ...options })
  }
  return api
}
