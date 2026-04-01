// ASHMART POS - Supabase Database Connection
// Database Client Initialization

// Create Supabase client
const supabaseClient = supabase.createClient(
  'https://cl7an79dil.supabase.co',
  'sb_publishable_7cl7AN79DiLHFQZaFC_KmA_O7CvQsn0'
);

// Test connection (optional)
async function testConnection() {
  try {
    const { data, error } = await supabaseClient.from('products').select('count');
    if (error) throw error;
    console.log('✓ Supabase connected successfully');
    return true;
  } catch (error) {
    console.log('⚠ Supabase offline - using local storage fallback');
    return false;
  }
}

// Initialize on load
testConnection();

// Export for use
window.supabaseClient = supabaseClient;

console.log('ASHMART Database initialized');
