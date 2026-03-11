import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

export const supabase = createClient(supabaseUrl, supabaseAnonKey)

// TypeScript types for the database schema
export type Expense = {
    id: number;
    amount: number;
    description: string | null;
    date: string; // ISO date string
    category: string;
    created_at: string; // ISO date string
}