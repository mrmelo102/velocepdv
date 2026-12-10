import { createClient } from '@supabase/supabase-js';

export const SUPABASE_URL = 'https://lrekynskvzqrpbjfjtyn.supabase.co';
export const SUPABASE_ANON_KEY = 'sb_publishable_sQ9x7Kx9kJcBo1mdSA9utw_qQAaVX1O';

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);