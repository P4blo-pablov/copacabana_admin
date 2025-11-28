import { createClient } from "@supabase/supabase-js";

/*export const client = createClient(
    process.env.VITE_APP_SUPABASE_URL,
    process.env.VITE_APP_SUPABASE_KEY   
);*/
const supabaseUrl = import.meta.env.VITE_APP_SUPABASE_URL;
const supabaseKey = import.meta.env.VITE_APP_SUPABASE_KEY;

export const client = createClient(supabaseUrl, supabaseKey);
