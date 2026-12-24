
import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL?.trim()
const supabaseKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim()

export const supabaseConfigured = Boolean(
    supabaseUrl && supabaseKey
)

export const supabase = supabaseConfigured
    ? createClient(supabaseUrl, supabaseKey)
    : null

export async function testSupabaseConnection() {
    if (!supabaseConfigured) {
        return {
            connected: false,
            message: 'Supabase environment variables are missing.'
        }
    }

    const { error } = await supabase
        .from('projects')
        .select('id')
        .limit(1)

    if (error) {
        return {
            connected: false,
            message: error.message
        }
    }

    return {
        connected: true,
        message: 'Supabase database connection successful.'
    }
}
console.log('Supabase URL:', supabaseUrl)
console.log('Supabase Key exists:', Boolean(supabaseKey))
console.log('Supabase configured:', supabaseConfigured)