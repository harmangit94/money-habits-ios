import { createClient } from '@supabase/supabase-js';
import AsyncStorage from '@react-native-async-storage/async-storage';

const SUPABASE_URL = 'https://fxiaarnmllbcvoistmbw.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_pj6_uOQ-gHBSOKdfi_J6sA_H172jDfk';

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: {
    storage: AsyncStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});
