
import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";

const SUPABASE_URL = "https://jwdenjjlazpkxtqrkopx.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_SixCcKc6RY2EaVuMm2oTgw_HdxGYfX_";

export const supabase = createClient(
  SUPABASE_URL,
  SUPABASE_PUBLISHABLE_KEY
);
