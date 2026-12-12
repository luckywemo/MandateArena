import {supabaseReady,json} from "@/lib/server";
export const dynamic="force-dynamic";
export async function GET(){return json({demo:!supabaseReady(),database:supabaseReady()?"supabase":"local-demo"});}
