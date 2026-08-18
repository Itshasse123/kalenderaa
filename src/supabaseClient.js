import { createClient } from '@supabase/supabase-js'

const supabaseUrl = 'https://erkhoqslmjmemuutvzbi.supabase.co'

const supabasePublishableKey =
  'sb_publishable_lVwI9zxN6zVod0S1AShWpQ_f8uhEN0V'

export const supabase = createClient(
  supabaseUrl,
  supabasePublishableKey
)